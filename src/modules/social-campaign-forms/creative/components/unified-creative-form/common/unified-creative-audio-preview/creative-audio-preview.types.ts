import type { ChangeEvent, RefObject } from 'react';

export type UnifiedCreativeAudioVariant = 'minimal' | 'default' | 'publish';

export interface UnifiedCreativeAudioPreviewProps {
  url: string;
  variant?: UnifiedCreativeAudioVariant;
  fileName?: string;
  metaLine?: string;
  wide?: boolean;
  onClear?: () => void;
  previewOnly?: boolean;
}

export interface AudioPlayerState {
  audioRef: RefObject<HTMLAudioElement>;
  playing: boolean;
  ringProgress: number;
  currentTime: number;
  duration: number;
  toggle: () => void;
  onSeekChange: (e: ChangeEvent<HTMLInputElement>) => void;
}