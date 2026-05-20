import { carterColors } from 'shyftlabs-dsl';

const FALLBACK_SEQUENCE = [
  carterColors['brand-500'],
  carterColors['light-blue'],
  carterColors['purple-700'],
  carterColors['orange-700'],
  carterColors['green-700'],
  carterColors['pink'],
  carterColors['indigo-700'],
  carterColors['yellow-700'],
  carterColors['red-500'],
] as const;

function normalizeChannelKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[_\s-]+/g, ' ');
}

function stableIndexForUnknown(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i += 1) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % FALLBACK_SEQUENCE.length;
}

export function getPerformanceChannelChartColor(channelName: string): string {
  const key = normalizeChannelKey(channelName);
  if (key.includes('instagram')) return carterColors['orange'];
  if (key.includes('snapchat')) return carterColors['yellow-500'];
  if (key.includes('tiktok')) return carterColors['red-500'];
  if (key.includes('messenger')) return carterColors['light-blue'];
  if (key.includes('facebook') || key.includes('meta facebook')) return carterColors['light-blue'];
  if (key.includes('meta') || key.includes('meta ads')) return carterColors['light-blue'];
  if (key.includes('google') || key.includes('dv360') || key.includes('dv 360')) return carterColors['green-500'];
  if (key.includes('trade') || key.includes('ttd') || key.includes('the trade desk')) return carterColors['blue'];
  if (key.includes('yahoo')) return carterColors['purple'];
  if (key.includes('carter')) return carterColors['brand-600'];

  return FALLBACK_SEQUENCE[stableIndexForUnknown(key)];
}
