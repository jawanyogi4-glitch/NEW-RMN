import { useMemo, useRef, useState } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { EnumDisplayAssetType, UnifiedPlacementAsset } from 'types';
import { Headphones as HeadphonesIcon, EyeOffIcon, MusicIcon, PauseIcon, PlayIcon, Video as VideoIcon } from '@/lib/icons';
import { AssetType } from '@/index';
import { resolveDisplayAssetPreviewImage, isDisplayHtmlAssetType } from '@/common/helpers/display-asset-preview.helper';
import styles from './unified-creative-preview-card.module.scss';

interface UnifiedCreativePreviewCardProps {
  asset: UnifiedPlacementAsset;
  assetType?: AssetType;
  hidePlacementBar?: boolean;
}

const UnifiedCreativePreviewCard: React.FC<UnifiedCreativePreviewCardProps> = ({
  asset,
  assetType = 'image',
  hidePlacementBar = false,
}) => {
  const url = asset.assetUrl?.trim() ?? '';
  const placementLabel = asset.placementName?.trim() || asset.placementId?.trim() || 'Placement';
  const aspectLabel = formatAspectRatioLabel(asset);

  const displayAssetType = asset.assetType as EnumDisplayAssetType | undefined;
  const isDisplayHtml = isDisplayHtmlAssetType(displayAssetType);
  const resolvedImageUrl = useMemo(
    () => resolveDisplayAssetPreviewImage(url, displayAssetType, asset.backupImageUrl),
    [url, displayAssetType, asset.backupImageUrl],
  );

  return (
    <div className={styles.container}>
      <div className={styles.preview_shell}>
        {assetType === 'image' && (
          isDisplayHtml ? (
            resolvedImageUrl
              ? <ImageCard url={resolvedImageUrl} placementLabel={placementLabel} />
              : <PreviewNotAvailable />
          ) : (
            <ImageCard url={url} placementLabel={placementLabel} />
          )
        )}
        {assetType === 'video' && <VideoCard url={url} />}
        {assetType === 'audio' && <AudioCard url={url} />}
      </div>

      {!hidePlacementBar && (
        <div className={styles.placement_strip}>
          {asset.channelLogoUrl && (
            <img src={asset.channelLogoUrl} alt={placementLabel} className={styles.channel_logo} />
          )}
          <div className={styles.placement_text}>
            <Typography variant="body-medium" trimLength={30} color={carterColors['text-900']}>
              {placementLabel}
            </Typography>
            <Typography variant="caption-regular" color={carterColors['text-600']}>
              {aspectLabel}
            </Typography>
          </div>
        </div>
      )}
    </div>
  );
};

function formatAspectRatioLabel(asset: UnifiedPlacementAsset): string {
  const ratios = asset.aspectRatios?.filter((r): r is string => typeof r === 'string' && r.trim().length > 0);
  if (ratios && ratios.length > 1) {
    return ratios.join(' or ');
  }
  if (ratios?.length === 1) {
    return ratios[0];
  }
  if (asset.aspectRatio?.trim()) {
    return asset.aspectRatio.trim();
  }
  if (asset.dimensions?.trim()) {
    return asset.dimensions.trim();
  }
  return '—';
}

function formatMediaTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSeconds = Math.floor(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function seekMediaByTrackClick(
  event: React.MouseEvent<HTMLButtonElement>,
  media: HTMLMediaElement | null,
  duration: number,
  setCurrentTime: React.Dispatch<React.SetStateAction<number>>,
): void {
  if (!media || !Number.isFinite(duration) || duration <= 0) {
    return;
  }
  if (event.detail === 0) {
    return;
  }
  const { left, width } = event.currentTarget.getBoundingClientRect();
  if (width <= 0) {
    return;
  }
  const clickedRatio = (event.clientX - left) / width;
  const boundedRatio = Math.min(1, Math.max(0, clickedRatio));
  const targetTime = boundedRatio * duration;
  media.currentTime = targetTime;
  setCurrentTime(targetTime);
}

interface MediaControlsProps {
  mediaType?: 'audio';
  mediaIcon: React.ReactNode;
  progressPercent: number;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onTrackClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onPlayToggle: () => void;
}

const MediaControls: React.FC<MediaControlsProps> = ({
  mediaType,
  mediaIcon,
  progressPercent,
  currentTime,
  duration,
  isPlaying,
  onTrackClick,
  onPlayToggle,
}) => {
  return (
    <div className={styles.media_controls} data-type={mediaType}>
      <div className={styles.media_type_icon}>{mediaIcon}</div>
      <div className={styles.media_progress_section}>
        <button type="button" className={styles.media_progress_track} onClick={onTrackClick}>
          <div className={styles.media_progress_fill} style={{ width: `${progressPercent}%` }} />
        </button>
        <div className={styles.media_time_row}>
          <Typography variant="caption-regular" color={carterColors['text-500']}>
            {formatMediaTime(currentTime)}
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-500']}>
            {formatMediaTime(duration)}
          </Typography>
        </div>
      </div>

      <button type="button" className={styles.media_play_button} onClick={onPlayToggle}>
        {isPlaying ? (
          <PauseIcon size={12} color={carterColors['grey-100']} />
        ) : (
          <PlayIcon size={12} color={carterColors['grey-100']} />
        )}
      </button>
    </div>
  );
};

const PreviewNotAvailable: React.FC = () => (
  <div className={styles.preview_not_available}>
    <EyeOffIcon size={20} color={carterColors['text-400']} />
    <Typography variant="caption-regular" color={carterColors['text-400']}>
      Preview not available
    </Typography>
  </div>
);

const ImageCard: React.FC<{ url: string; placementLabel: string }> = ({ url, placementLabel }) => {
  return <img src={url} alt={placementLabel} className={styles.image_card} />;
};

const VideoCard: React.FC<{ url: string }> = ({ url }) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const progressPercent = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0;

  return (
    <div className={styles.video_card}>
      <div className={styles.video_preview}>
        <video
          ref={videoRef}
          src={url}
          className={styles.video_media}
          playsInline
          preload="metadata"
          onLoadedMetadata={() => {
            setDuration(videoRef.current?.duration ?? 0);
          }}
          onTimeUpdate={() => {
            setCurrentTime(videoRef.current?.currentTime ?? 0);
          }}
          onEnded={() => {
            const video = videoRef.current;
            if (video) {
              video.currentTime = 0;
            }
            setCurrentTime(0);
            setIsPlaying(false);
          }}
        />
      </div>

      <MediaControls
        mediaIcon={<VideoIcon size={12} color={carterColors['grey-100']} />}
        progressPercent={progressPercent}
        currentTime={currentTime}
        duration={duration}
        isPlaying={isPlaying}
        onTrackClick={event => {
          seekMediaByTrackClick(event, videoRef.current, duration, setCurrentTime);
        }}
        onPlayToggle={() => {
          if (isPlaying) {
            setIsPlaying(false);
            videoRef.current?.pause();
          } else {
            videoRef.current
              ?.play()
              .then(() => {
                setIsPlaying(true);
              })
              .catch(() => {
                setIsPlaying(false);
              });
          }
        }}
      />
    </div>
  );
};

const AudioCard: React.FC<{ url: string }> = ({ url }) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const progressPercent = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0;

  return (
    <div className={styles.audio_card}>
      <div className={styles.audio_preview}>
        <div className={styles.audio_preview_badge}>
          <HeadphonesIcon size={26} color={carterColors['grey-100']} />
        </div>
        <audio
          ref={audioRef}
          src={url}
          className={styles.audio_media}
          preload="metadata"
          onLoadedMetadata={() => {
            setDuration(audioRef.current?.duration ?? 0);
          }}
          onTimeUpdate={() => {
            setCurrentTime(audioRef.current?.currentTime ?? 0);
          }}
          onEnded={() => {
            const audio = audioRef.current;
            if (audio) {
              audio.currentTime = 0;
            }
            setCurrentTime(0);
            setIsPlaying(false);
          }}
        />
      </div>

      <MediaControls
        mediaType="audio"
        mediaIcon={<MusicIcon size={12} color={carterColors['grey-100']} />}
        progressPercent={progressPercent}
        currentTime={currentTime}
        duration={duration}
        isPlaying={isPlaying}
        onTrackClick={event => {
          seekMediaByTrackClick(event, audioRef.current, duration, setCurrentTime);
        }}
        onPlayToggle={() => {
          if (isPlaying) {
            setIsPlaying(false);
            audioRef.current?.pause();
          } else {
            audioRef.current
              ?.play()
              .then(() => {
                setIsPlaying(true);
              })
              .catch(() => {
                setIsPlaying(false);
              });
          }
        }}
      />
    </div>
  );
};

export default UnifiedCreativePreviewCard;
