import type { ChangeEvent, CSSProperties, FC } from 'react';
import { Music, Pause, Play } from 'lucide-react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { formatAudioPreviewTime } from './audio-preview-utils';
import { ClearButton } from './clear-button.component';
import styles from './unified-creative-audio-preview.module.scss';

export interface DefaultPlayerProps {
  duration: number;
  previewOnly: boolean;
  playing: boolean;
  currentTime: number;
  onSeekChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onClear?: () => void;
  toggle: () => void;
}

interface InteractiveSeekAreaProps {
  duration: number;
  currentTime: number;
  seekDisabled: boolean;
  seekPct: number;
  onSeekChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

const InteractiveSeekArea: FC<InteractiveSeekAreaProps> = ({
  duration,
  currentTime,
  seekDisabled,
  seekPct,
  onSeekChange,
}) => (
  <>
    <input
      type="range"
      className={styles.seekBar}
      min={0}
      max={seekDisabled ? 0 : duration}
      step={0.01}
      value={seekDisabled ? 0 : Math.min(currentTime, duration)}
      onChange={onSeekChange}
      disabled={seekDisabled}
      aria-label="Seek audio"
      style={{ '--seek-fill': `${seekPct}%` } as CSSProperties}
    />
    <div className={styles.timeRow}>
      <Typography variant="caption-regular" color={carterColors['text-500']}>
        {formatAudioPreviewTime(currentTime)}
      </Typography>
      <Typography variant="caption-regular" color={carterColors['text-500']}>
        {formatAudioPreviewTime(duration)}
      </Typography>
    </div>
  </>
);

export const DefaultPlayer: FC<DefaultPlayerProps> = ({
  duration,
  previewOnly,
  playing,
  currentTime,
  onSeekChange,
  onClear,
  toggle,
}) => {
  const seekDisabled = !Number.isFinite(duration) || duration <= 0;
  const seekPct = seekDisabled ? 0 : Math.min(100, Math.max(0, (currentTime / duration) * 100));

  if (previewOnly) {
    return (
      <div className={styles.previewOnlyPlate} aria-label="Audio preview (visual only)">
        <div className={styles.previewOnlyIconContainer}>
          <Music className={styles.previewOnlyIcon} strokeWidth={2} size={32} aria-hidden />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.playerCard}>
      <div className={styles.artwork} aria-hidden>
        <Music className={styles.artworkIcon} strokeWidth={2} />
      </div>

      <div className={styles.mainCol}>
        <InteractiveSeekArea
          duration={duration}
          currentTime={currentTime}
          seekDisabled={seekDisabled}
          seekPct={seekPct}
          onSeekChange={onSeekChange}
        />
      </div>

      <div className={styles.controlCluster}>
        <button
          type="button"
          className={styles.playFab}
          onClick={toggle}
          aria-label={playing ? 'Pause audio' : 'Play audio'}
        >
          {playing ? (
            <Pause size={22} strokeWidth={2.25} color={carterColors['white']} />
          ) : (
            <Play
              size={22}
              strokeWidth={0}
              fill={carterColors['white']}
              color={carterColors['white']}
              className={styles.playTriangle}
            />
          )}
        </button>
        {typeof onClear === 'function' && <ClearButton onClear={onClear} />}
      </div>
    </div>
  );
};
