import { FileCode2Icon, type LucideIcon } from 'lucide-react';
import { FileTextIcon, Headphones, ImagePlus, Video } from '@/lib/icons';

/** Extensions used when `File.type` is empty but accept uses a `topLevel/*` token. */
const EXTENSIONS_BY_TOP_LEVEL: Record<string, readonly string[]> = {
  image: ['.jpg', '.jpeg', '.jpe', '.png', '.gif', '.webp', '.bmp', '.svg', '.ico', '.tif', '.tiff', '.heic', '.heif'],
  video: ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.m4v', '.wmv', '.mpeg', '.mpg', '.qt'],
  audio: ['.mp3', '.wav', '.ogg', '.oga', '.m4a', '.aac', '.flac', '.opus', '.wma'],
};

/** When `File.type` is empty, map exact MIME tokens (from accept) to filename suffixes. */
const EXACT_MIME_TO_EXTENSIONS: Record<string, readonly string[]> = {
  'video/mp4': ['.mp4', '.m4v'],
  'video/quicktime': ['.mov', '.qt'],
  'video/webm': ['.webm'],
  'video/x-msvideo': ['.avi'],
  'text/plain': ['.txt', '.text', '.srt', '.vtt', '.csv', '.md', '.log'],
};

function parseAcceptTokens(acceptTypes: string): string[] {
  return acceptTypes
    .split(',')
    .map(part => part.trim())
    .filter(Boolean);
}

function matchesWildcardMime(name: string, mime: string, token: string): boolean {
  const prefix = token.slice(0, -1);
  if (mime.startsWith(prefix)) {
    return true;
  }
  if (mime) {
    return false;
  }
  const top = token.slice(0, token.indexOf('/'));
  const exts = EXTENSIONS_BY_TOP_LEVEL[top];
  return exts ? exts.some(ext => name.endsWith(ext)) : false;
}

function matchesExactMimeWhenTypeEmpty(name: string, token: string): boolean {
  const byMime = EXACT_MIME_TO_EXTENSIONS[token];
  if (byMime?.some(ext => name.endsWith(ext))) {
    return true;
  }
  const slash = token.indexOf('/');
  if (slash === -1) {
    return false;
  }
  const subtype = token.slice(slash + 1);
  return Boolean(subtype && subtype !== '*' && name.endsWith(`.${subtype}`));
}

function fileMatchesToken(file: File, token: string): boolean {
  const t = token.trim().toLowerCase();
  const name = file.name.toLowerCase();
  const mime = (file.type || '').toLowerCase();

  if (t.startsWith('.')) {
    return name.endsWith(t);
  }
  if (!t.includes('/')) {
    return false;
  }
  if (t.endsWith('/*')) {
    return matchesWildcardMime(name, mime, t);
  }
  if (mime === t) {
    return true;
  }
  if (!mime) {
    return matchesExactMimeWhenTypeEmpty(name, t);
  }
  return false;
}

export function fileMatchesAcceptList(file: File, acceptTypes: string): boolean {
  const tokens = parseAcceptTokens(acceptTypes);
  if (tokens.length === 0) {
    return true;
  }
  return tokens.some(token => fileMatchesToken(file, token));
}

export function partitionFilesByAccept(files: File[], acceptTypes?: string): { accepted: File[]; rejected: File[] } {
  const raw = acceptTypes?.trim();
  if (!raw) {
    return { accepted: files, rejected: [] };
  }
  const accepted: File[] = [];
  const rejected: File[] = [];
  for (const file of files) {
    if (fileMatchesAcceptList(file, raw)) {
      accepted.push(file);
    } else {
      rejected.push(file);
    }
  }
  return { accepted, rejected };
}

export function filesToFileList(files: File[]): FileList {
  const dt = new DataTransfer();
  files.forEach(f => {
    dt.items.add(f);
  });
  return dt.files;
}

export function getAcceptDropZoneIcon(acceptTypes?: string): LucideIcon {
  const raw = acceptTypes?.trim().toLowerCase();
  if (!raw) {
    return ImagePlus;
  }
  if (raw.includes('image')) {
    return ImagePlus;
  }
  if (raw.includes('video')) {
    return Video;
  }
  if (raw.includes('audio')) {
    return Headphones;
  }
  if (raw.includes('zip')) {
    return FileCode2Icon;
  }
  return FileTextIcon;
}
