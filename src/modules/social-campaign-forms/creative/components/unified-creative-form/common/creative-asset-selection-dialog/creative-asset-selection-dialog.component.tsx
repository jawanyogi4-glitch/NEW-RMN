import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { Button, carterColors, SearchInput, Typography } from 'shyftlabs-dsl';
import { Eye, Upload } from 'lucide-react';
import { CloseIcon, ImagePlus, PlayIcon } from '@/lib/icons';
import { Skeleton } from '@/lib/material-ui';
import MediaService from '@/services/media/media.service';
import { UnifiedPlacementWithChannelGroup, UnifiedDisplayPlacementEntry } from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import {
  placementAspectToNumber,
  ratiosMatch,
} from '@/modules/social-campaign-forms/creative/utils/placement-aspect-match.util';
import PreviewOverflowLabelList from '@/components/preview-overflow-label-list/preview-overflow-label-list.component';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { toTitleCase } from '@/common/utils';
import { parseUnifiedCreativePlacementDimensionSizes } from '../unified-creative-placement-selection/unified-creative-placement-selection.helper';
import styles from './creative-asset-selection-dialog.module.scss';

const normalizeLibraryFilterValues = (values: Array<string | undefined | null>): string[] =>
  Array.from(new Set(values.map(value => value?.trim()).filter((value): value is string => Boolean(value))));

const buildLibraryAssetFilters = ({
  placement,
  searchMedia,
  adType,
  channelCode,
}: {
  placement?: UnifiedDisplayPlacementEntry | null;
  searchMedia: string;
  adType?: string;
  channelCode?: string;
}) => {
  const sizes = normalizeLibraryFilterValues([
    ...(placement?.dimensions?.split(',') ?? []),
    ...parseUnifiedCreativePlacementDimensionSizes(placement?.dimensions ?? ''),
  ]);
  const aspectRatios = normalizeLibraryFilterValues(placement?.aspectRatios ?? []);
  const adTypes = normalizeLibraryFilterValues(adType ? [adType] : []);
  const channelCodes = normalizeLibraryFilterValues(channelCode ? [channelCode] : []);
  const search = searchMedia.trim();

  const hasRequiredFilter =
    sizes.length > 0 ||
    aspectRatios.length > 0 ||
    adTypes.length > 0 ||
    channelCodes.length > 0 ||
    search.length > 0;

  return {
    hasRequiredFilter,
    filters: {
      sizes,
      aspectRatios,
      adTypes,
      channelCodes,
      search,
    },
  };
};

interface ICreativeAssetSelectionDialog {
  availableAssets: string[];
  placementWithChannel?: UnifiedPlacementWithChannelGroup | null;
  onClose: () => void;
  onApply?: (selectedUrl: string) => void;
  onImportNewAsset?: () => void;
  /** When set to video, preview uses a video element and tile meta prefers video dimensions. */
  previewMediaType?: 'image' | 'video';
  adType?: string;
}

const CreativeAssetSelectionDialog: React.FC<ICreativeAssetSelectionDialog> = props => {
  const [searchMedia, setSearchMedia] = useState('');
  const unifiedCreativeService = useMemo(() => new UnifiedCreativeService(), []);
  const { placementWithChannel, onClose, onApply, onImportNewAsset, previewMediaType, adType } = props;
  const placement = placementWithChannel?.placement ?? null;
  const channelCode = placementWithChannel?.channelGroup?.channelCode ?? undefined;
  const libraryAssetFilters = useMemo(
    () =>
      buildLibraryAssetFilters({
        placement: placement ?? undefined,
        searchMedia,
        adType,
        channelCode,
      }),
    [placement, searchMedia, adType, channelCode],
  );
  const { data: libraryAssets, isLoading: assetsLoading } = useSWR(
    libraryAssetFilters.hasRequiredFilter
      ? { key: 'unified-fav-assets', filters: libraryAssetFilters.filters }
      : null,
    payload =>
      unifiedCreativeService.getLibraryCreativeAssets(
        {
          filters: payload.filters,
        },
        { silent: true },
      ),
  );
  const channelGroup = placementWithChannel?.channelGroup ?? null;
  const linkedAssetUrl = placementWithChannel?.linkedAssetUrl;

  const localAssets = props.availableAssets ?? [];

  // Merge locally-uploaded assets with library assets, deduplicating by URL.
  // The SWR result previously shadowed props.availableAssets, hiding uploaded images.
  const availableAssets = useMemo(() => {
    const seen = new Set(localAssets);
    return [...localAssets, ...(libraryAssets ?? []).filter((u): u is string => u != null && !seen.has(u))];
  }, [localAssets, libraryAssets]);

  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applyBusy, setApplyBusy] = useState(false);

  const mediaService = useMemo(() => new MediaService(), []);

  const assetsKey = availableAssets.join('\u0000');
  const linked = typeof linkedAssetUrl === 'string' ? linkedAssetUrl.trim() : '';

  useEffect(() => {
    if (availableAssets.length === 0) {
      setSelectedUrl(null);
      return;
    }
    if (linked && availableAssets.includes(linked)) {
      setSelectedUrl(linked);
      return;
    }
    setSelectedUrl(prev => (prev != null && availableAssets.includes(prev) ? prev : availableAssets[0] ?? ''));
  }, [placement?.placementId, channelGroup?.channelCode, assetsKey, linked]);

  const ratioLabelsKey = useMemo(
    () => (placement?.aspectRatios ?? []).filter(Boolean).join('\u0001'),
    [placement?.aspectRatios],
  );

  useEffect(() => {
    let cancelled = false;
    const url = selectedUrl?.trim() ?? '';
    const ratioLabels = ratioLabelsKey ? ratioLabelsKey.split('\u0001') : [];

    if (!url || ratioLabels.length === 0) {
      setApplyError(null);
      setApplyBusy(false);
      return;
    }

    setApplyBusy(true);
    setApplyError(null);

    mediaService
      .getMediaUrlDisplayMeta(url)
      .then(response => {
        if (cancelled) return;
        if (
          response.kind === 'audio' ||
          response.width == null ||
          response.height == null ||
          response.width <= 0 ||
          response.height <= 0
        ) {
          setApplyError("Could not read this asset's dimensions.");
          return;
        }
        const assetRatio = response.width / response.height;
        const matches = ratioLabels.some(label => {
          const target = placementAspectToNumber(label);
          return target != null && ratiosMatch(assetRatio, target);
        });
        if (!matches) {
          setApplyError(`Aspect ratio does not match. Required: ${ratioLabels.join(', ')}.`);
          return;
        }
        setApplyError(null);
      })
      .finally(() => {
        if (!cancelled) setApplyBusy(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedUrl, ratioLabelsKey, mediaService]);

  const handleOnApplyClick = () => {
    const url = selectedUrl?.trim();
    if (!url || applyError || applyBusy) return;
    onApply?.(url);
  };
  const mediaType = previewMediaType ? toTitleCase(previewMediaType) : 'image';
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-medium" color={carterColors['text-900']}>
          Update Creative
        </Typography>
        <Button icon={<CloseIcon />} size="small" variant="text-only" onClick={onClose} />
      </div>
      <div className={styles.body_container}>
        <div className={styles.selection_section}>
          <div className={styles.asset_grid}>
            <div className={styles.asset_filter}>
              <div className={styles.search_grow}>
                <SearchInput
                  key="search-media"
                  placeholder={`Search ${mediaType ?? 'image'}`}
                  onSearch={search => setSearchMedia(search)}
                />
              </div>
              {availableAssets.length !== 0 && (
                <Button label={`Upload ${mediaType ?? 'image'}`} onClick={() => onImportNewAsset?.()} />
              )}
            </div>
            {availableAssets.length === 0 && assetsLoading ? (
              <div className={styles.asset_container}>
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className={styles.asset_tile_skeleton}>
                    <Skeleton variant="rounded" className={styles.skeleton_thumb} />
                    <Skeleton variant="rounded" className={styles.skeleton_label_primary} />
                    <Skeleton variant="rounded" className={styles.skeleton_label_secondary} />
                  </div>
                ))}
              </div>
            ) : availableAssets.length === 0 ? (
              <div className={styles.selection_empty_container}>
                <ImagePlus size={40} color={carterColors['brand-500']} />
                <div className={styles.selection_empty_content}>
                  <Typography variant="body-semibold" color={carterColors['brand-700']}>
                    There are no Assets Linked
                  </Typography>
                  <Typography variant="caption-regular" color={carterColors['grey-900']} textAlign="center">
                    Upload an asset to use in this creative. It'll be saved to your library for reuse.
                  </Typography>
                </div>
                <Button
                  icon={<Upload />}
                  iconPosition="left"
                  label={`Upload ${mediaType ?? 'image'}`}
                  onClick={() => onImportNewAsset?.()}
                />
              </div>
            ) : (
              <div className={styles.asset_container}>
                {availableAssets.map(url => {
                  const isSelected = url === selectedUrl;
                  return (
                    <AssetTile
                      key={url}
                      url={url ?? ''}
                      isSelected={isSelected}
                      mediaType={previewMediaType}
                      onClick={() => {
                        setSelectedUrl(url);
                      }}
                    />
                  );
                })}
                {assetsLoading
                  ? Array.from({ length: 2 }).map((_, i) => (
                      <div key={`library-skeleton-${i}`} className={styles.asset_tile_skeleton}>
                        <Skeleton variant="rounded" className={styles.skeleton_thumb} />
                        <Skeleton variant="rounded" className={styles.skeleton_label_primary} />
                        <Skeleton variant="rounded" className={styles.skeleton_label_secondary} />
                      </div>
                    ))
                  : null}
              </div>
            )}
          </div>
        </div>
        <div className={styles.preview_section}>
          {channelGroup != null ? (
            <div className={styles.placement_banner}>
              {channelGroup.channelLogo ? (
                <img src={channelGroup.channelLogo} alt="" className={styles.banner_channel_logo} />
              ) : null}
              <div className={styles.banner_text}>
                <div className={styles.banner_title}>
                  <Typography variant="body-medium" color={carterColors['text-900']}>
                    {placement?.placementName ?? channelGroup.channelName ?? channelGroup.channelCode}
                  </Typography>
                </div>
                {placement ? (
                  <div className={styles.sizes_wrapper}>
                    <PreviewOverflowLabelList items={placement.aspectRatios ?? []} />
                    {Number(placement.aspectRatios?.length) > 0 && placement.dimensions ? (
                      <Typography variant="caption-regular" color={carterColors['text-400']}>
                        {'•'}
                      </Typography>
                    ) : null}
                    <PreviewOverflowLabelList
                      items={parseUnifiedCreativePlacementDimensionSizes(placement.dimensions ?? '')}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
          <div className={styles.preview_canvas}>
            {selectedUrl ? (
              <div className={styles.preview_canvas_inner}>
                {previewMediaType === 'video' ? (
                  <video
                    key={selectedUrl}
                    className={styles.preview_image}
                    controls
                    autoPlay
                    muted
                    playsInline
                    preload="metadata"
                    src={selectedUrl}
                  />
                ) : (
                  <img src={selectedUrl} alt="" className={styles.preview_image} />
                )}
              </div>
            ) : (
              <div className={styles.no_preview_container}>
                <Eye size={40} color={carterColors['brand-500']} />
                <div className={styles.no_preview_content}>
                  <Typography variant="body-semibold" color={carterColors['brand-700']}>
                    Select an Asset to Preview
                  </Typography>
                  <Typography variant="caption-regular" color={carterColors['grey-900']} textAlign="center">
                    Pick an asset on the left to preview how your creative will appear across channels.
                  </Typography>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {applyError ? (
        <div className={styles.footer_error_wrap}>
          <Typography variant="caption-regular" color={carterColors['red-500']}>
            {applyError}
          </Typography>
        </div>
      ) : null}
      <div className={styles.footer_container}>
        <Button label="Cancel" size="small" variant="text-only" onClick={onClose} />
        <Button
          label="Apply Change"
          disabled={
            !selectedUrl?.trim() ||
            selectedUrl.trim() === (typeof linkedAssetUrl === 'string' ? linkedAssetUrl.trim() : '') ||
            applyBusy ||
            !!applyError
          }
          size="small"
          onClick={handleOnApplyClick}
        />
      </div>
    </div>
  );
};

const mediaUrlDisplayMetaSwrKey = (assetUrl: string) => ['media-url-display-meta', assetUrl] as const;

/** Paused seek-to-frame preview in the grid; full playback with controls is in the preview panel. */
const VideoAssetTileThumbnail = ({ url }: { url: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const primedRef = useRef(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    primedRef.current = false;
    setLoadFailed(false);
    const v = videoRef.current;
    if (!v) return;

    const prime = () => {
      if (primedRef.current) return;
      primedRef.current = true;
      try {
        const dur = v.duration;
        const t = dur && Number.isFinite(dur) && dur > 0 ? Math.min(0.08, Math.max(0.001, dur * 0.002)) : 0.08;
        v.currentTime = t;
      } catch {
        try {
          v.currentTime = 0;
        } catch {
          /* ignore */
        }
      }
      v.pause();
    };

    const onLoadedData = () => prime();
    const onError = () => setLoadFailed(true);

    if (v.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      prime();
    } else {
      v.addEventListener('loadeddata', onLoadedData);
    }
    v.addEventListener('error', onError);

    return () => {
      v.removeEventListener('loadeddata', onLoadedData);
      v.removeEventListener('error', onError);
    };
  }, [url]);

  if (loadFailed) {
    return (
      <span className={styles.asset_tile_video_thumb_wrap}>
        <span className={styles.asset_tile_video_thumb_fallback}>
          <PlayIcon size={28} strokeWidth={1.75} className={styles.asset_tile_video_play_icon} aria-hidden />
        </span>
      </span>
    );
  }

  return (
    <span className={styles.asset_tile_video_thumb_wrap}>
      <video
        ref={videoRef}
        src={url}
        muted
        playsInline
        preload="metadata"
        className={styles.asset_tile_video_thumb}
        tabIndex={-1}
        onSeeked={e => {
          e.currentTarget.pause();
        }}
        onPlay={e => {
          e.currentTarget.pause();
        }}
      />
      <span className={styles.asset_tile_video_play_overlay} aria-hidden>
        <PlayIcon size={22} strokeWidth={2} className={styles.asset_tile_video_play_icon} />
      </span>
    </span>
  );
};

const AssetTile = ({
  url,
  isSelected,
  onClick,
  mediaType,
}: {
  url: string;
  isSelected: boolean;
  onClick: () => void;
  mediaType?: 'image' | 'video';
}) => {
  const mediaService = useMemo(() => new MediaService(), []);

  const { data: meta, isLoading } = useSWR(url ? mediaUrlDisplayMetaSwrKey(url) : null, ([, assetUrl]) =>
    mediaService.getMediaUrlDisplayMeta(assetUrl),
  );

  const fileName = meta?.fileName ?? mediaService.fileNameFromAssetUrl(url);
  let dimLabel: string | null = null;
  if (meta != null) {
    if (meta.kind !== 'audio' && meta?.height != null && meta?.width != null) {
      dimLabel = mediaService.formatDimensions(meta.width, meta.height);
    }
  }

  return (
    <button type="button" className={styles.asset_tile} data-selected={isSelected} onClick={onClick}>
      <span className={styles.asset_tile_thumb}>
        {mediaType === 'video' ? (
          <VideoAssetTileThumbnail url={url} />
        ) : (
          <img src={url} alt="" className={styles.asset_tile_image} />
        )}
      </span>
      <div className={styles.asset_tile_meta}>
        {isLoading ? (
          <div className={styles.asset_tile_meta_loader}>
            <Skeleton variant="rounded" height={14} className={styles.asset_tile_meta_skeleton_primary} />
            <Skeleton variant="rounded" height={14} className={styles.asset_tile_meta_skeleton_secondary} />
          </div>
        ) : (
          <>
            <Typography variant="body-medium" color={carterColors['text-800']} trimLength={10}>
              {fileName}
            </Typography>
            <Typography variant="body-medium" color={carterColors['text-800']}>
              {dimLabel ?? '—'}
            </Typography>
          </>
        )}
      </div>
    </button>
  );
};

export default CreativeAssetSelectionDialog;
