import { getAppBaseUrl } from '@/common/helpers';

const DEFAULT_MAX_WRAPPER_DEPTH = 8;

/**
 * Google Ad Manager `gampad/ads` VAST often returns an empty document when `correlator` is
 * missing or blank. Open-source players and the IMA SDK typically inject a correlator before
 * requesting the tag; we mirror that so pasted sample URLs behave the same in the browser.
 */
function ensureGoogleGampadCorrelator(vastUrl: string): string {
  try {
    const u = new URL(vastUrl.trim());
    const host = u.hostname.toLowerCase();
    if (!host.includes('doubleclick.net')) return vastUrl.trim();
    if (!u.pathname.includes('gampad/ads')) return vastUrl.trim();

    const correlator = u.searchParams.get('correlator');
    if (correlator != null && correlator.trim() !== '') return vastUrl.trim();

    u.searchParams.set('correlator', `${Date.now()}${Math.floor(Math.random() * 1000)}`);
    return u.toString();
  } catch {
    return vastUrl.trim();
  }
}

function isXmlParseError(doc: Document): boolean {
  return Boolean(doc.querySelector('parsererror'));
}

function pickBestMediaFile(doc: Document): Element | null {
  const mediaFiles = Array.from(doc.querySelectorAll('MediaFile'));
  if (mediaFiles.length === 0) return null;

  const mp4Files = mediaFiles.filter(mf => {
    const t = mf.getAttribute('type')?.toLowerCase() ?? '';
    return t.includes('mp4') || t.includes('video/mp4');
  });

  const candidates = mp4Files.length > 0 ? mp4Files : mediaFiles;
  const sorted = [...candidates].sort((a, b) => {
    const bitrateA = parseInt(a.getAttribute('bitrate') ?? '0', 10);
    const bitrateB = parseInt(b.getAttribute('bitrate') ?? '0', 10);
    return bitrateB - bitrateA;
  });

  return sorted[0] ?? null;
}

const AUDIO_MIME_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/aac', 'audio/mp4', 'audio/ogg', 'audio/wav'];

function pickBestAudioMediaFile(doc: Document): Element | null {
  const mediaFiles = Array.from(doc.querySelectorAll('MediaFile'));
  if (mediaFiles.length === 0) return null;

  const audioFiles = mediaFiles.filter(mf => {
    const t = mf.getAttribute('type')?.toLowerCase() ?? '';
    return AUDIO_MIME_TYPES.some(at => t.includes(at));
  });

  return (audioFiles.length > 0 ? audioFiles : mediaFiles)[0] ?? null;
}

function buildVastProxyRequestUrl(targetVastUrl: string): string {
  const base = getAppBaseUrl() || '';
  return `${base}/api/vast-proxy?url=${encodeURIComponent(targetVastUrl)}`;
}

export async function extractAudioUrlFromVast(
  vastUrl: string,
  signal?: AbortSignal,
  depth = 0,
  maxDepth = DEFAULT_MAX_WRAPPER_DEPTH,
): Promise<string | null> {
  if (depth > maxDepth) return null;
  const fetchUrl = ensureGoogleGampadCorrelator(vastUrl);
  try {
    const response = await fetch(buildVastProxyRequestUrl(fetchUrl), { signal, credentials: 'same-origin' });
    if (!response.ok) return null;
    const text = await response.text();
    const parser = new DOMParser();
    const xml = parser.parseFromString(text, 'application/xml');
    if (isXmlParseError(xml)) return null;
    const vastAdTagUri = xml.querySelector('VASTAdTagURI');
    const inner = vastAdTagUri?.textContent?.trim();
    if (inner) return extractAudioUrlFromVast(inner, signal, depth + 1, maxDepth);
    const best = pickBestAudioMediaFile(xml);
    const url = best?.textContent?.trim() ?? null;
    return url || null;
  } catch {
    return null;
  }
}

/**
 * Fetches VAST XML via same-origin API proxy (avoids browser CORS and localhost Referer issues
 * with ad servers), unwraps VASTAdTagURI wrappers, and returns the best MediaFile URL for preview.
 */
export async function extractVideoUrlFromVast(
  vastUrl: string,
  signal?: AbortSignal,
  depth = 0,
  maxDepth = DEFAULT_MAX_WRAPPER_DEPTH,
): Promise<string | null> {
  if (depth > maxDepth) return null;

  const fetchUrl = ensureGoogleGampadCorrelator(vastUrl);

  try {
    const response = await fetch(buildVastProxyRequestUrl(fetchUrl), {
      signal,
      credentials: 'same-origin',
    });
    if (!response.ok) return null;

    const text = await response.text();
    const parser = new DOMParser();
    const xml = parser.parseFromString(text, 'application/xml');
    if (isXmlParseError(xml)) return null;

    const vastAdTagUri = xml.querySelector('VASTAdTagURI');
    const inner = vastAdTagUri?.textContent?.trim();
    if (inner) {
      return extractVideoUrlFromVast(inner, signal, depth + 1, maxDepth);
    }

    const best = pickBestMediaFile(xml);
    const url = best?.textContent?.trim() ?? null;
    return url || null;
  } catch {
    return null;
  }
}
