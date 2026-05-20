import type { FC } from 'react';
import { Music, Pause, Play } from 'lucide-react';
import { Button } from 'shyftlabs-dsl';
import {
  AUDIO_PREVIEW_RING_CIRCUMFERENCE,
  AUDIO_PREVIEW_RING_R,
} from './audio-preview.constants';
import styles from './unified-creative-audio-preview.module.scss';

interface MinimalPreviewPlateProps {
  /** previewOnly=true: static icon plate */
  previewOnly: true;
}

interface MinimalInteractiveProps {
  previewOnly: false;
  playing: boolean;
  ringProgress: number;
  toggle: () => void;
}

export type MinimalPlayerProps = MinimalPreviewPlateProps | MinimalInteractiveProps;

export const MinimalPlayer: FC<MinimalPlayerProps> = props => {
  if (props.previewOnly) {
    return (
      <div className={styles.minimalPreviewPlate} aria-label="Audio preview (visual only)">
        <Music className={styles.minimalPreviewIcon} strokeWidth={2} />
      </div>
    );
  }

  const { playing, ringProgress, toggle } = props;

  return (
    <Button
      type="button"
      variant="text-only"
      className={styles.playBtn}
      onClick={toggle}
      aria-label={playing ? 'Pause audio' : 'Play audio'}
    >
      <svg className={styles.ring} viewBox="0 0 100 100" aria-hidden>
        <circle className={styles.ringTrack} cx="50" cy="50" r={AUDIO_PREVIEW_RING_R} />
        <circle
          className={styles.ringProgress}
          cx="50"
          cy="50"
          r={AUDIO_PREVIEW_RING_R}
          transform="rotate(-90 50 50)"
          strokeDasharray={AUDIO_PREVIEW_RING_CIRCUMFERENCE}
          strokeDashoffset={AUDIO_PREVIEW_RING_CIRCUMFERENCE * (1 - ringProgress)}
        />
      </svg>
      <span className={styles.playIcon}>
        {playing ? <Pause size={28} strokeWidth={2} /> : <Play size={28} strokeWidth={2} />}
      </span>
    </Button>
  );
};
