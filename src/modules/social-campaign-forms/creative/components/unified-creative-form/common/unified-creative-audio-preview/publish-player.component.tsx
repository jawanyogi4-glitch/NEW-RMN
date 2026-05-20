import type { ChangeEvent, CSSProperties, FC } from 'react';
import { Music, Pause, Play } from 'lucide-react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { formatAudioPreviewTime } from './audio-preview-utils';
import styles from './unified-creative-audio-preview.module.scss';

export interface PublishPlayerProps {
  duration: number;
  playing: boolean;
  currentTime: number;
  onSeekChange: (e: ChangeEvent<HTMLInputElement>) => void;
  toggle: () => void;
  fileName?: string;
  metaLine?: string;
}

export const PublishPlayer: FC<PublishPlayerProps> = ({
  duration,
  playing,
  currentTime,
  onSeekChange,
  toggle,
  fileName,
  metaLine,
}) => {
  const seekDisabled = !Number.isFinite(duration) || duration <= 0;
  const seekPct = seekDisabled ? 0 : Math.min(100, Math.max(0, (currentTime / duration) * 100));
  const title = fileName?.trim() || 'Audio';

  return (
    <div className={styles.publishCard}>
      <div className={styles.publishArtwork} aria-hidden>
        <Music className={styles.publishArtworkIcon} strokeWidth={2} />
      </div>

      <div className={styles.publishMainCol}>
        <div className={styles.publishHeaderRow}>
          <Typography variant="caption-semibold" color={carterColors['white']}>
            {title}
          </Typography>
          {metaLine ? (
            <Typography variant="caption-regular" color={carterColors['grey-100']}>
              {metaLine}
            </Typography>
          ) : null}
        </div>

        <input
          type="range"
          className={styles.publishSeekBar}
          min={0}
          max={seekDisabled ? 0 : duration}
          step={0.01}
          value={seekDisabled ? 0 : Math.min(currentTime, duration)}
          onChange={onSeekChange}
          disabled={seekDisabled}
          aria-label="Seek audio"
          style={{ '--seek-fill': `${seekPct}%` } as CSSProperties}
        />

        <div className={styles.publishTimeRow}>
          <Typography variant="caption-regular" color={carterColors['text-100']}>
            {formatAudioPreviewTime(currentTime)}
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-100']}>
            {formatAudioPreviewTime(duration)}
          </Typography>
        </div>
      </div>

      <button
        type="button"
        className={styles.publishPlayFab}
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
    </div>
  );
};
