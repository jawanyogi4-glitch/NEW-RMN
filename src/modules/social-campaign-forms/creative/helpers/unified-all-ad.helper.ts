export async function extractAdSizesFromZip(file: File): Promise<string[]> {
  try {
    const JSZip = (await import('jszip')).default;
    const zip = await JSZip.loadAsync(file);

    let htmlContent: string | null = null;
    const indexFile = zip.file('index.html');
    if (indexFile) {
      htmlContent = await indexFile.async('string');
    } else {
      zip.forEach((_path, entry) => {
        if (!htmlContent && !entry.dir && entry.name.endsWith('.html')) {
          // defer read; handled below
        }
      });
      // fallback: first html file found
      const firstHtmlEntry = Object.values((zip as any).files as Record<string, any>).find(
        (f: any) => !f.dir && f.name.endsWith('.html'),
      );
      if (firstHtmlEntry) {
        htmlContent = await firstHtmlEntry.async('string');
      }
    }

    return htmlContent ? detectAdSizesFromTagOrUrl(htmlContent) : [];
  } catch {
    return [];
  }
}

export function detectAdSizesFromTagOrUrl(raw: string): string[] {
  const seen = new Set<string>();
  const add = (w: number, h: number) => {
    if (w > 0 && h > 0) seen.add(`${w}x${h}`);
  };

  try {
    const doc = new DOMParser().parseFromString(raw, 'text/html');
    doc.querySelectorAll('[style]').forEach(el => {
      const s = el.getAttribute('style') ?? '';
      const w = s.match(/\bwidth\s*:\s*(\d+)px/i);
      const h = s.match(/\bheight\s*:\s*(\d+)px/i);
      if (w && h) add(+w[1], +h[1]);
    });
    doc.querySelectorAll('[width][height]').forEach(el => {
      add(+(el.getAttribute('width') ?? 0), +(el.getAttribute('height') ?? 0));
    });
    doc.querySelectorAll('meta[name="ad.size"]').forEach(el => {
      const content = el.getAttribute('content') ?? '';
      const w = content.match(/width=(\d+)/i);
      const h = content.match(/height=(\d+)/i);
      if (w && h) add(+w[1], +h[1]);
    });
  } catch {
    // DOMParser unavailable
  }

  const execAll = (re: RegExp, fn: (m: RegExpExecArray) => void) => {
    let m: RegExpExecArray | null;
    while ((m = re.exec(raw)) !== null) fn(m);
  };
  execAll(/[?&;]sz=(\d+)x(\d+)/gi, m => add(+m[1], +m[2]));
  execAll(/width=(\d+)[,&]height=(\d+)/gi, m => add(+m[1], +m[2]));
  execAll(/data-width=["']?(\d+)["']?[^>]*data-height=["']?(\d+)/gi, m => add(+m[1], +m[2]));

  return Array.from(seen);
}

export const UNIFIED_DISPLAY_BEST_PRACTICES = [
  'Use high-resolution files for best rendering quality.',
  'Ensure your creative matches the aspect ratio recommended for your selected placements.',
  'For Facebook and Instagram, you can choose different creatives as per the placements with text variations to improve Ad delivery.',
];

export const HTML5_CODE_PLACEHOLDER = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="ad.size" content="width=728,height=90">
</head>
<body>
  <script>var clickTag = "";<\/script>
</body>
</html>`;

export const UNIFIED_DISPLAY_HTML_BEST_PRACTICES = [
  'Declare var clickTag = "" as an empty string — the DSP replaces it with the Landing Page URL at serve time.',
  'Your .zip must contain index.html as the entry point. All paths must be relative — no external CDN links.',
  'Keep total bundle size under 2 MB for fast load.',
  'Upload a backup image below for environments where HTML5 is blocked.',
];

export const UNIFIED_VIDEO_BEST_PRACTICES = [
  'Use MP4 (H.264) when possible; minimum 1280×720 for HD placements.',
  'Keep file size within platform limits (check max file size in upload tooltip).',
  'Match aspect ratio to your target placements for best auto-assignment.',
  'Thumbnail is required for all video creatives; closed captions are required for CTV and recommended for accessibility.',
];

export const UNIFIED_VIDEO_VAST_TAG_BEST_PRACTICES = [
  'Use a tag that returns an inline or wrapped linear MP4 when possible.',
  'Thumbnail is generated from the first frame of the linear file when the CDN allows it (CORS).',
];
