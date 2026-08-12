import { carterColors } from 'shyftlabs-dsl';

const OFFSITE_CHANNEL_BRAND_COLORS = {
  META_ADS: carterColors['light-blue'],
  META_FACEBOOK: carterColors['light-blue'],
  META_INSTAGRAM: '#E1306C',
  YAHOO_DSP: carterColors['purple'],
  GOOGLE_ADS: '#4285F4',
  DV360: carterColors['green-500'],
  SNAPCHAT: carterColors['yellow-700'],
  PINTEREST: '#E60023',
  TIKTOK: '#69C9DF',
  TRADE_DESK: carterColors['red-700'],
  YOUTUBE: '#FF0000',
} as const;

const DEFAULT_OFFSITE_CHANNEL_COLOR = '#6B7280';

export const getOffsiteChannelBrandColor = (code: string | undefined | null): string => {
  if (!code) return DEFAULT_OFFSITE_CHANNEL_COLOR;
  return (
    OFFSITE_CHANNEL_BRAND_COLORS[code as keyof typeof OFFSITE_CHANNEL_BRAND_COLORS] || DEFAULT_OFFSITE_CHANNEL_COLOR
  );
};
