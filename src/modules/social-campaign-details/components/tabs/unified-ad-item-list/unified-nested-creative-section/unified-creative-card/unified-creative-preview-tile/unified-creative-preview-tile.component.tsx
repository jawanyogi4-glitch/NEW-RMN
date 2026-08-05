import { useMemo, useRef, useState } from 'react';
import { EnumDisplayAssetType, UnifiedCreative, UnifiedPlacementAsset } from 'types';
import { carterColors, Chip, Typography } from 'shyftlabs-dsl';
import {
  ArrowLeft,
  ArrowRight,
  EyeOffIcon,
  MoreHorizontalIcon,
  Headphones as HeadphonesIcon,
  MusicIcon,
  PauseIcon,
  PlayIcon,
} from '@/lib/icons';
import { resolveDisplayAssetPreviewImage, isDisplayHtmlAssetType } from '@/common/helpers/display-asset-preview.helper';
import MoreMenu from '@/components/menu/menu.component';
import {
  getCreativeOptionsSocialCampaign,
  useCreativeHelper,
} from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import { resolveNativeCardPreviewSlides } from '@/modules/social-campaign-details/helpers/native-creative-preview.helper';
import styles from './unified-creative-preview-tile.module.scss';

interface UnifiedCreativePreviewTileProps {
  creative: UnifiedCreative;
  refreshList?: () => void;
  onViewDetailsClick?: (creative: UnifiedCreative) => void;
}

const getAssetType = (creative: UnifiedCreative) => {
  switch (creative.type) {
    case 'DISPLAY':
      return 'image';
    case 'VIDEO':
    case 'CTV':
      return 'video';
    case 'AUDIO':
      return 'audio';
    default:
      return 'image';
  }
};

const UnifiedCreativePreviewTile: React.FC<UnifiedCreativePreviewTileProps> = ({
  creative,
  refreshList,
  onViewDetailsClick,
}) => {
  const isNative = creative.type === 'NATIVE';
  const nativeSlides = useMemo(() => (isNative ? resolveNativeCardPreviewSlides(creative) : []), [creative, isNative]);

  const hasMultipleAssets = isNative ? nativeSlides.length > 1 : Number(creative.placementAssets?.length) > 1;
  const [visibleAssetIndex, setVisibleAssetIndex] = useState<number>(0);

  const { handleCreativeEdit, onStatusClick, onSuspendClick } = useCreativeHelper();
  const { hasFullAccess } = useSocialCampaignPermission();

  const assetType = getAssetType(creative);

  const options = getCreativeOptionsSocialCampaign(creative, {
    onEditClick: handleCreativeEdit,
    onSuspendClick: creative => onSuspendClick(creative, refreshList),
    onStatusClick: creative => onStatusClick(creative, refreshList),
    onViewDetailsClick,
    hasEditPermission: hasFullAccess,
  });

  const slideCount = isNative ? nativeSlides.length : Number(creative.placementAssets?.length);

  const { visibleAsset, visibleNativeSlide, hasPreviousAsset, hasNextAsset } = useMemo(() => {
    const hasPreviousAsset = visibleAssetIndex > 0;
    const hasNextAsset = visibleAssetIndex < slideCount - 1;
    return {
      visibleAsset: creative.placementAssets?.[visibleAssetIndex] as UnifiedPlacementAsset,
      visibleNativeSlide: nativeSlides[visibleAssetIndex],
      hasPreviousAsset,
      hasNextAsset,
    };
  }, [creative.placementAssets, nativeSlides, slideCount, visibleAssetIndex]);

  const handlePreviousAsset = () => {
    setVisibleAssetIndex(visibleAssetIndex - 1);
  };

  const handleNextAsset = () => {
    setVisibleAssetIndex(visibleAssetIndex + 1);
  };

  if (isNative) {
    if (!nativeSlides.length) {
      return (
        <div className={styles.container}>
          <Typography>No Preview Available</Typography>
        </div>
      );
    }

    return (
      <div className={styles.container}>
        {visibleNativeSlide?.mediaType === 'video' ? (
          <VideoCard url={visibleNativeSlide.mediaUrl} />
        ) : (
          <ImageCard url={visibleNativeSlide?.mediaUrl ?? ''} placementLabel={visibleNativeSlide?.label ?? ''} />
        )}
        {visibleNativeSlide?.dimensionsLabel && (
          <Chip className={styles.ratio_chip} label={visibleNativeSlide.dimensionsLabel} />
        )}
        <MoreMenu className={styles.more_menu} options={options} Icon={MoreHorizontalIcon} />
        {hasMultipleAssets && (
          <div className={styles.pagination_container}>
            <button disabled={!hasPreviousAsset} onClick={handlePreviousAsset}>
              <ArrowLeft />
            </button>
            <Typography variant="caption-medium" color={carterColors['text-600']}>
              {visibleAssetIndex + 1} / {nativeSlides.length}
            </Typography>
            <button disabled={!hasNextAsset} onClick={handleNextAsset}>
              <ArrowRight />
            </button>
          </div>
        )}
      </div>
    );
  }

  const displayAssetType = visibleAsset?.assetType as EnumDisplayAssetType | undefined;
  const isDisplayHtml = isDisplayHtmlAssetType(displayAssetType);
  const resolvedImageUrl = useMemo(
    () => resolveDisplayAssetPreviewImage(visibleAsset?.assetUrl, displayAssetType, visibleAsset?.backupImageUrl),
    [visibleAsset?.assetUrl, displayAssetType, visibleAsset?.backupImageUrl],
  );

  return (
    <div className={styles.container}>
      {assetType === 'image' && (
        isDisplayHtml ? (
          resolvedImageUrl
            ? <ImageCard url={resolvedImageUrl} placementLabel={visibleAsset?.placementId ?? ''} />
            : <PreviewNotAvailable />
        ) : (
          <ImageCard url={visibleAsset?.assetUrl ?? ''} placementLabel={visibleAsset?.placementId ?? ''} />
        )
      )}
      {assetType === 'video' && <VideoCard url={visibleAsset?.assetUrl ?? ''} />}
      {assetType === 'audio' && <AudioCard url={visibleAsset?.assetUrl ?? ''} />}
      {assetType !== 'audio' && visibleAsset?.aspectRatio && (
        <Chip className={styles.ratio_chip} label={visibleAsset?.aspectRatio ?? ''} />
      )}
      <MoreMenu className={styles.more_menu} options={options} Icon={MoreHorizontalIcon} />
      {hasMultipleAssets && (
        <div className={styles.pagination_container}>
          <button disabled={!hasPreviousAsset} onClick={handlePreviousAsset}>
            <ArrowLeft />
          </button>
          <Typography variant="caption-medium" color={carterColors['text-600']}>
            {visibleAssetIndex + 1} / {creative.placementAssets?.length}
          </Typography>
          <button disabled={!hasNextAsset} onClick={handleNextAsset}>
            <ArrowRight />
          </button>
        </div>
      )}
    </div>
  );
};

const PreviewNotAvailable: React.FC = () => (
  <div className={styles.preview_not_available}>
    <EyeOffIcon size={20} color="#999" />
    <Typography variant="caption-regular" color="#999">
      Preview not available
    </Typography>
  </div>
);

const ImageCard: React.FC<{ url: string; placementLabel: string }> = ({ url, placementLabel }) => {
  return <img className={styles.image_card} src={url} alt={placementLabel} />;
};

const VideoCard: React.FC<{ url: string }> = ({ url }) => {
  return (
    <div className={styles.video_card}>
      <video src={url} autoPlay loop playsInline muted />
    </div>
  );
};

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

function formatMediaTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSeconds = Math.floor(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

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
          <HeadphonesIcon size={28} color={carterColors['grey-100']} />
        </div>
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

      <div className={styles.audio_controls_strip}>
        <div className={styles.audio_type_icon}>
          <MusicIcon size={14} color={carterColors['grey-100']} />
        </div>

        <div className={styles.media_controls}>
          <button
            type="button"
            className={styles.media_progress_track}
            onClick={event => {
              seekMediaByTrackClick(event, audioRef.current, duration, setCurrentTime);
            }}
          >
            <div className={styles.media_progress_fill} style={{ width: `${progressPercent}%` }} />
          </button>
          <div className={styles.media_time_row}>
            <Typography variant="caption-regular" color={carterColors['text-600']}>
              {formatMediaTime(currentTime)}
            </Typography>
            <Typography variant="caption-regular" color={carterColors['text-600']}>
              {formatMediaTime(duration)}
            </Typography>
          </div>
        </div>

        <button
          type="button"
          className={styles.media_play_button}
          onClick={() => {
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
        >
          {isPlaying ? (
            <PauseIcon size={12} color={carterColors['grey-100']} />
          ) : (
            <PlayIcon size={12} color={carterColors['grey-100']} />
          )}
        </button>
      </div>
    </div>
  );
};

export default UnifiedCreativePreviewTile;
