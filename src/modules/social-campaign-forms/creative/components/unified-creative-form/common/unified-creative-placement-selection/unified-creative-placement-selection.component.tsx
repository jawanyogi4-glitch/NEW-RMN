import {
  CarterAccordion,
  CarterCheckbox,
  carterColors,
  CarterSwitch,
  SearchInput,
  Tooltip,
  Typography,
} from 'shyftlabs-dsl';
import { ClipboardPenLine, Headphones, TriangleAlert, Video, XIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactEventHandler, type ReactNode } from 'react';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import PreviewOverflowLabelList from '@/components/preview-overflow-label-list/preview-overflow-label-list.component';
import styles from './unified-creative-placement-selection.module.scss';
import {
  buildUnifiedCreativePlacementRowMap,
  filterUnifiedCreativePlacementChannelGroups,
  isUnifiedPlacementRowChecked,
  parseUnifiedCreativePlacementDimensionSizes,
  unifiedPlacementThumbnailUrlLooksLikeVideo,
  type UnifiedCreativePlacementChannelAccordionTitleProps,
  type UnifiedCreativePlacementRowProps,
  type UnifiedCreativePlacementSelectionProps,
} from './unified-creative-placement-selection.helper';

const UnifiedCreativePlacementSelection: React.FC<UnifiedCreativePlacementSelectionProps> = props => {
  const {
    channelGroups,
    placementAssets,
    notesActionEnabled = true,
    placementAssetThumbnailMode = 'image',
    exclusiveSinglePlacementSelection = false,
    lockedPlacementIds,
    hideEmptyPlacementThumbnail = false,
    placementActionIcon,
    placementLinkedIcon,
    getPlacementActionEnabled,
    unsupportedChannelCodes,
    unsupportedLabel,
    onChannelToggle,
    onPlacementCheck,
    onNotesClick,
    onPlacementAssetImageClick,
  } = props;
  const rowMap = buildUnifiedCreativePlacementRowMap(placementAssets);
  const templatePlacementLock = Boolean(lockedPlacementIds?.size);
  const explicitSingleSelectionLock = useMemo(
    () =>
      !templatePlacementLock &&
      exclusiveSinglePlacementSelection &&
      placementAssets.some(r => r.isPlacementChecked === true),
    [templatePlacementLock, exclusiveSinglePlacementSelection, placementAssets],
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const filteredGroups = useMemo(
    () => filterUnifiedCreativePlacementChannelGroups(channelGroups, searchQuery),
    [channelGroups, searchQuery],
  );

  return (
    <div className={styles.container}>
      <div className={styles.search_container}>
        <SearchInput placeholder="Search Channel Placements" onSearch={setSearchQuery} />
      </div>
      {filteredGroups.length ? (
        filteredGroups.map((item, index) => {
          const channelPlacements = templatePlacementLock
            ? item.placements.filter(p => lockedPlacementIds!.has(String(p.placementId)))
            : item.placements;
          const channelChecked =
            channelPlacements.length > 0 &&
            channelPlacements.every(p => isUnifiedPlacementRowChecked(rowMap.get(String(p.placementId))));
          const isChannelUnsupported = unsupportedChannelCodes?.has(item.channelCode) ?? false;

          return (
            <CarterAccordion
              key={item.channelCode}
              contentPadding="0px"
              defaultOpen={index === 0}
              themeProps={{
                container: {
                  className: styles.accordion_wrapper,
                },
              }}
              title={
                <ChannelAccordionTitle
                  item={item}
                  channelChecked={channelChecked}
                  channelSwitchDisabled={templatePlacementLock || isChannelUnsupported}
                  onChannelToggle={onChannelToggle}
                />
              }
            >
              <div className={styles.accordion_body}>
                {item.placements.map(placement => {
                  const pid = String(placement.placementId);
                  const asset = rowMap.get(pid);
                  const placementChecked = isUnifiedPlacementRowChecked(asset);
                  const imageUrl = typeof asset?.assetUrl === 'string' ? asset.assetUrl.trim() : '';
                  const showAssetWarning = placementChecked && !imageUrl && !hideEmptyPlacementThumbnail;
                  const placementCheckboxDisabled =
                    templatePlacementLock ||
                    isChannelUnsupported ||
                    (explicitSingleSelectionLock && asset?.isPlacementChecked !== true);
                  const isEditable =
                    !isChannelUnsupported &&
                    (getPlacementActionEnabled ? getPlacementActionEnabled(asset) : notesActionEnabled);

                  return (
                    <ChannelPlacementList
                      key={placement.placementId}
                      onPlacementCheck={onPlacementCheck}
                      onNotesClick={onNotesClick}
                      onPlacementAssetImageClick={onPlacementAssetImageClick}
                      isEditable={isEditable}
                      placementAssetThumbnailMode={placementAssetThumbnailMode}
                      hideEmptyPlacementThumbnail={hideEmptyPlacementThumbnail}
                      placementCheckboxDisabled={placementCheckboxDisabled}
                      placementActionIcon={placementActionIcon}
                      placementLinkedIcon={placementLinkedIcon}
                      item={placement}
                      asset={asset}
                      placementChecked={placementChecked}
                      showAssetWarning={showAssetWarning}
                      unsupportedLabel={isChannelUnsupported ? unsupportedLabel : undefined}
                    />
                  );
                })}
              </div>
            </CarterAccordion>
          );
        })
      ) : (
        <NoDataPlaceholder
          className={styles.no_data_wrapper}
          animated
          title="No Placement Found"
          description="Modify Search Query or try again later"
        />
      )}
    </div>
  );
};

const ChannelAccordionTitle: React.FC<UnifiedCreativePlacementChannelAccordionTitleProps> = ({
  item,
  channelChecked,
  channelSwitchDisabled = false,
  onChannelToggle,
}) => {
  return (
    <div className={styles.accordion_title_container}>
      <CarterSwitch
        size="small"
        id={`${item.channelCode}-switch`}
        checked={channelChecked}
        disabled={channelSwitchDisabled}
        onChange={({ target }) => onChannelToggle?.(item.channelCode, target.checked)}
      />
      <div className={styles.channel_info}>
        {item.channelLogo && <img src={item.channelLogo} className={styles.channel_img} alt={item.channelCode} />}
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          {item.channelName}
        </Typography>
      </div>
    </div>
  );
};

const LABELS_PREVIEW_MAX = 3;

const ChannelPlacementList: React.FC<UnifiedCreativePlacementRowProps> = ({
  item,
  asset,
  placementChecked,
  isEditable,
  showAssetWarning,
  placementCheckboxDisabled = false,
  placementAssetThumbnailMode = 'image',
  hideEmptyPlacementThumbnail = false,
  placementActionIcon,
  placementLinkedIcon,
  unsupportedLabel,
  onPlacementCheck,
  onNotesClick,
  onPlacementAssetImageClick,
}) => {
  const imageUrl = typeof asset?.assetUrl === 'string' ? asset.assetUrl.trim() : '';
  const hasAspectRatios = item.aspectRatios.length > 0;
  const hasDimensionSizes = parseUnifiedCreativePlacementDimensionSizes(item.dimensions).length > 0;
  const useVideoThumb =
    Boolean(imageUrl) &&
    (placementAssetThumbnailMode === 'video' ||
      (placementAssetThumbnailMode === 'image' && unifiedPlacementThumbnailUrlLooksLikeVideo(imageUrl)));
  const [videoThumbFailed, setVideoThumbFailed] = useState(false);
  const didSeekVideoThumb = useRef(false);
  useEffect(() => {
    setVideoThumbFailed(false);
    didSeekVideoThumb.current = false;
  }, [imageUrl, placementAssetThumbnailMode]);

  const handlePlacementVideoLoadedMetadata: ReactEventHandler<HTMLVideoElement> = e => {
    if (didSeekVideoThumb.current) return;
    const v = e.currentTarget;
    try {
      const t =
        Number.isFinite(v.duration) && v.duration > 0 ? Math.min(0.05, Math.max(v.duration / 1000, 0.001)) : 0.001;
      v.currentTime = t;
      didSeekVideoThumb.current = true;
    } catch {
      /* metadata not seekable yet */
    }
  };
  const emptyThumbLabel =
    placementAssetThumbnailMode === 'audio'
      ? 'No Audio'
      : placementAssetThumbnailMode === 'video'
      ? 'No Video'
      : 'No Image';
  const assetWarningTitle =
    placementAssetThumbnailMode === 'audio'
      ? 'Selected placement has no audio asset'
      : placementAssetThumbnailMode === 'video'
      ? 'Selected placement has no video asset'
      : 'Selected placement has no image';

  let placementThumb: ReactNode;
  if (!imageUrl) {
    placementThumb = (
      <Typography variant="caption-regular" textAlign="center">
        {emptyThumbLabel}
      </Typography>
    );
  } else if (placementLinkedIcon) {
    placementThumb = (
      <div className={styles.placement_thumb_button} aria-label="Media linked">
        {placementLinkedIcon}
      </div>
    );
  } else if (placementAssetThumbnailMode === 'audio') {
    placementThumb = (
      <div className={styles.placement_thumb_button} aria-label="Show audio in preview">
        <Headphones color={carterColors['grey-700']} size={18} aria-hidden />
      </div>
    );
  } else if (useVideoThumb) {
    placementThumb = (
      <button
        type="button"
        className={styles.placement_thumb_button}
        onClick={() => onPlacementAssetImageClick?.(imageUrl)}
        aria-label="Show creative in preview"
      >
        {videoThumbFailed ? (
          <Video color={carterColors['grey-700']} size={18} aria-hidden className={styles.placement_thumb_icon} />
        ) : (
          <video
            className={styles.placement_thumb}
            src={imageUrl}
            muted
            playsInline
            preload="metadata"
            tabIndex={-1}
            aria-hidden
            onLoadedMetadata={handlePlacementVideoLoadedMetadata}
            onError={() => setVideoThumbFailed(true)}
          />
        )}
      </button>
    );
  } else {
    placementThumb = (
      <button
        type="button"
        className={styles.placement_thumb_button}
        onClick={() => onPlacementAssetImageClick?.(imageUrl)}
        aria-label="Show creative in preview"
      >
        <img src={imageUrl} alt="" className={styles.placement_thumb} />
      </button>
    );
  }

  return (
    <div className={`${styles.placement_item}${unsupportedLabel ? ` ${styles.placement_item_unsupported}` : ''}`}>
      <CarterCheckbox
        checked={placementChecked}
        disabled={placementCheckboxDisabled}
        onChange={({ target }) => onPlacementCheck?.(item, target.checked)}
      />
      <div className={styles.placement_row}>
        {!(hideEmptyPlacementThumbnail && !imageUrl) ? (
          <div className={styles.placement_image_wrapper}>{placementThumb}</div>
        ) : null}
        <div>
          <Typography color={carterColors['text-900']} variant="body-medium">
            {item.placementName}
          </Typography>
          <div className={styles.sizes_wrapper}>
            <PreviewOverflowLabelList items={item.aspectRatios} previewMax={LABELS_PREVIEW_MAX} />
            {hasAspectRatios && hasDimensionSizes ? (
              <Typography variant="caption-regular" color={carterColors['text-400']}>
                {'•'}
              </Typography>
            ) : null}
            <PreviewOverflowLabelList
              items={parseUnifiedCreativePlacementDimensionSizes(item.dimensions)}
              previewMax={LABELS_PREVIEW_MAX}
            />
          </div>
        </div>
      </div>
      <div className={styles.placement_actions}>
        {unsupportedLabel ? (
          <div className={styles.placement_no_tag}>
            <XIcon size={10} />
            <Typography variant="caption-regular" color={carterColors['red-500']}>
              {unsupportedLabel}
            </Typography>
          </div>
        ) : (
          <>
            {showAssetWarning ? (
              <Tooltip title={assetWarningTitle} placement="top" variant="warning">
                <TriangleAlert color={carterColors['yellow-500']} size={16} />
              </Tooltip>
            ) : null}
            {isEditable && (
              <button type="button" className={styles.note_btn} onClick={() => onNotesClick?.(item)}>
                {placementActionIcon ?? <ClipboardPenLine color={carterColors['grey-900']} size={16} />}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default UnifiedCreativePlacementSelection;
