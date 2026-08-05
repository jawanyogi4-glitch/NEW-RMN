import { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, Link, TriangleAlert, Video as VideoIcon } from 'lucide-react';
import { Button, CarterDrawer, CarterInput, Typography, carterColors } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { EnumDisplayAssetType, VideoSourceType } from 'types';
import { ButtonGroup } from 'carter-dsl';
import Field from '@/components/field/field.component';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import FilePickerDropzone, {
  type FilePickerDropzoneHandle,
} from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import FileListPreview from '@/components/file-list-preview/file-list-preview.component';
import MediaService from '@/services/media/media.service';
import { BOOLEAN_ENUM } from '@/common/constants';
import { CircularProgress, Dialog } from '@/lib/material-ui';
import { CloseIcon } from '@/lib/icons';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { useUnifiedPlacementSelectionActions } from '@/modules/social-campaign-forms/creative/hooks/use-unified-placement-selection-actions.hook';
import { useUnifiedVideoUpload } from '@/modules/social-campaign-forms/creative/hooks/use-unified-video-upload.hook';
import { mergePlacementAssetsForVideoDimensions } from '@/modules/social-campaign-forms/creative/utils/video-placement-aspect-sync.util';
import { extractVideoUrlFromVast } from '@/modules/social-campaign-forms/creative/utils/vast-parser.util';
import { captureJpegPosterFromVideoUrl } from '@/modules/social-campaign-forms/creative/utils/video-poster-from-url.util';
import { UNIFIED_VIDEO_CREATIVE_HELPER } from '@/modules/social-campaign-forms/helpers/constants';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import {
  UnifiedDisplayChannelGroup,
  UnifiedDisplayPlacementEntry,
  UnifiedPlacementWithChannelGroup,
} from '../../../helpers/unified-display-ad.helper';
import CreativeAssetSelectionDialog from '../common/creative-asset-selection-dialog/creative-asset-selection-dialog.component';
import UnifiedCreativePlacementSelection from '../common/unified-creative-placement-selection/unified-creative-placement-selection.component';
import { placementNameFieldsForApi } from '../common/unified-creative-placement-selection/unified-creative-placement-selection.helper';
import UnifiedCreativePreview from '../common/unified-creative-preview/unified-creative-preview.component';
import BestPracticesAccordion from '../common/best-practices-accordion/best-practices-accordion.component';
import {
  UNIFIED_VIDEO_BEST_PRACTICES,
  UNIFIED_VIDEO_VAST_TAG_BEST_PRACTICES,
} from '../../../helpers/unified-all-ad.helper';
import CopiedFromWarning from '../common/copied-from-warning/copied-from-warning.component';
import styles from './unified-video-form.module.scss';

const VIDEO_SOURCE_OPTIONS = [
  { label: 'Upload Asset', value: VideoSourceType.Video },
  { label: '3rd Party Asset  URL', value: VideoSourceType.VastTag },
  {
    label: 'Generate VAST',
    value: VideoSourceType.GeneratedVast,
    additionalProps: { disabled: true },
  },
];

type UnifiedVideoFormProps = {
  channelGroups: UnifiedDisplayChannelGroup[];
};

const UnifiedVideoForm = ({ channelGroups }: UnifiedVideoFormProps) => {
  const { values, setFieldValue, setValues, errors, touched } = useFormikContext<UnifiedCreativeFormInput>();
  const { isViewMode } = useCreativeFormContext();
  const mediaService = useMemo(() => new MediaService(), []);

  const getFilenameFromUrl = (url: string): string => {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const filename = pathname.split('/').pop() || url;
      return decodeURIComponent(filename);
    } catch {
      return url;
    }
  };

  const { handleFileSelect, previewFileList, removeUploadedAssetByUrl, clearUploadedVideos } =
    useUnifiedVideoUpload(channelGroups);
  const { onChannelToggle, onPlacementCheck } = useUnifiedPlacementSelectionActions(channelGroups);

  const [assetDialogOpen, setAssetDialogOpen] = useState(false);
  const [isVideoMetadataLoading, setIsVideoMetadataLoading] = useState(false);
  const filePickerRef = useRef<FilePickerDropzoneHandle>(null);
  const assetDialogContextRef = useRef<UnifiedPlacementWithChannelGroup>(null);
  const [previewSelectionUrl, setPreviewSelectionUrl] = useState<string | null>(null);
  const [vastVideoUrl, setVastVideoUrl] = useState<string | null>(null);
  const [isVastLoading, setIsVastLoading] = useState(false);
  const [vastError, setVastError] = useState<string | null>(null);
  const [vastPlacementDialogOpen, setVastPlacementDialogOpen] = useState(false);
  const [vastPlacementDialogTag, setVastPlacementDialogTag] = useState('');
  const [vastPlacementDialogError, setVastPlacementDialogError] = useState<string | null>(null);
  const vastPlacementDialogRef = useRef<UnifiedPlacementWithChannelGroup | null>(null);
  const videoTabStashRef = useRef<
    Partial<Record<string, {
      thumbnailUrl: string;
      aspectRatio: string;
      duration: string;
      assetUrl: string;
      placementAssets: UnifiedPlacementAssetFormRow[];
    }>>
  >({});

  const vc = values.videoCard;
  const sourceType = vc?.videoSourceType ?? VideoSourceType.Video;
  const vcErrors = errors.videoCard as Record<string, string> | undefined;
  const vcTouched = touched.videoCard as Record<string, boolean> | undefined;
  const captionsRequiredForAdType = values.adType === 'CTV';

  // Sync videoTabStashRef from Formik: re-seeds on mount/ad-type-remount AND resets when cleared externally.
  // Also clears vastVideoUrl local state so the VAST preview doesn't persist after a reset.
  useEffect(() => {
    const persisted = (values as any).videoTabStash;
    if (persisted && typeof persisted === 'object') {
      videoTabStashRef.current = persisted;
    } else {
      videoTabStashRef.current = {};
      setVastVideoUrl(null);
      setVastError(null);
    }
  }, [(values as any).videoTabStash]);

  const previewPoolKey = previewFileList.map(f => f.assetUrl).join('\u0001');
  useEffect(() => {
    const allowed = new Set(
      previewPoolKey
        .split('\u0001')
        .map(s => s.trim())
        .filter(Boolean),
    );
    const vastLinear = typeof vastVideoUrl === 'string' ? vastVideoUrl.trim() : '';
    if (sourceType === VideoSourceType.VastTag && vastLinear) {
      allowed.add(vastLinear);
    }
    setPreviewSelectionUrl(prev => {
      const p = typeof prev === 'string' ? prev.trim() : '';
      if (!p || !allowed.has(p)) return null;
      return prev;
    });
  }, [previewPoolKey, sourceType, vastVideoUrl]);

  const vastLinearPreview =
    sourceType === VideoSourceType.VastTag && typeof vastVideoUrl === 'string' ? vastVideoUrl.trim() : '';

  const shouldLockAspectRatioAndDuration =
    !isViewMode && (sourceType === VideoSourceType.Video ? previewFileList.length > 0 : Boolean(vastLinearPreview));

  /** In VAST mode, prefer the resolved linear file over any stale upload URLs still in the pool. */
  const mainPreviewUrl =
    previewSelectionUrl ||
    (sourceType === VideoSourceType.VastTag && vastLinearPreview ? vastLinearPreview : null) ||
    previewFileList[0]?.assetUrl ||
    (typeof values.assetUrl === 'string' && sourceType !== VideoSourceType.VastTag ? values.assetUrl : '') ||
    null;

  const valuesRef = useRef(values);
  valuesRef.current = values;

  useEffect(() => {
    const isVideoMode = sourceType === VideoSourceType.Video;
    const isVastMode = sourceType === VideoSourceType.VastTag;
    const selectedVideoUrl = typeof previewSelectionUrl === 'string' ? previewSelectionUrl.trim() : '';
    const fallbackVideoUrl = previewFileList[0]?.assetUrl?.trim() ?? '';
    let url = '';
    if (isVideoMode) {
      url = selectedVideoUrl || fallbackVideoUrl;
    } else if (isVastMode) {
      url = vastVideoUrl?.trim() ?? '';
    }

    if (!url) {
      setIsVideoMetadataLoading(false);
      return;
    }

    const abortController = new AbortController();
    const { signal } = abortController;
    let active = true;
    setIsVideoMetadataLoading(true);

    (async () => {
      try {
        const meta = await mediaService.getVideoMetadataFromUrl(url, signal);
        if (!active || signal.aborted) return;
        if (!meta) {
          return;
        }
        const v = valuesRef.current;
        const base: UnifiedPlacementAssetFormRow[] = Array.isArray(v.placementAssets) ? [...v.placementAssets] : [];
        const { placementAssets, touchedPlacementIds } = mergePlacementAssetsForVideoDimensions(
          base,
          channelGroups,
          url,
          meta.width,
          meta.height,
        );
        if (!active || signal.aborted) return;

        setValues(currentValues => {
          const updatedVideoCard = { ...currentValues.videoCard };
          if (meta?.durationSeconds) updatedVideoCard.duration = meta.durationSeconds;
          if (meta?.aspectRatio) updatedVideoCard.aspectRatio = meta.aspectRatio;
          const updated: UnifiedCreativeFormInput = { ...currentValues, videoCard: updatedVideoCard, placementAssets };
          if (touchedPlacementIds.length > 0) {
            const prevEnabled = new Set((currentValues.displayEnabledPlacementIds ?? []).map(String));
            touchedPlacementIds.forEach(id => prevEnabled.add(id));
            updated.displayEnabledPlacementIds = Array.from(prevEnabled);
          }
          return updated;
        }, true);

        if (isVastMode && !isViewMode) {
          const thumb = valuesRef.current.videoCard?.thumbnailUrl;
          const hasThumb = typeof thumb === 'string' && thumb.trim().length > 0;
          if (!hasThumb) {
            try {
              const blob = await captureJpegPosterFromVideoUrl(url, signal);
              if (!active || signal.aborted || !blob) return;
              const file = new File([blob], 'vast-poster.jpg', { type: 'image/jpeg' });
              const uploaded = await mediaService.uploadMediaViaPresignedUrl(file, 'vast-poster.jpg');
              const raw =
                (uploaded as { downloadUrl?: string; signedUrl?: string })?.downloadUrl ??
                (uploaded as { signedUrl?: string })?.signedUrl;
              const sanitized = raw?.split(/\s/).join('') ?? '';
              const stillEmpty =
                !valuesRef.current.videoCard?.thumbnailUrl || !String(valuesRef.current.videoCard.thumbnailUrl).trim();
              if (sanitized && active && !signal.aborted && stillEmpty) {
                setFieldValue('videoCard.thumbnailUrl', sanitized);
              }
            } catch {
              /* poster upload optional */
            }
          }
        }
      } finally {
        if (active) setIsVideoMetadataLoading(false);
      }
    })();

    return () => {
      active = false;
      abortController.abort();
      setIsVideoMetadataLoading(false);
    };
  }, [
    previewSelectionUrl,
    previewFileList[0]?.assetUrl,
    vastVideoUrl,
    mediaService,
    setFieldValue,
    setValues,
    sourceType,
    channelGroups,
    isViewMode,
  ]);

  useEffect(() => {
    const url = typeof values.assetUrl === 'string' ? values.assetUrl.trim() : '';
    if (sourceType !== VideoSourceType.VastTag || !url) {
      if (sourceType === VideoSourceType.VastTag) {
        setFieldValue('videoCard.aspectRatio', '');
        setFieldValue('videoCard.duration', '');
        setFieldValue('videoCard.thumbnailUrl', '');
      }
      setVastVideoUrl(null);
      setVastError(null);
      setIsVastLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsVastLoading(true);
    setVastError(null);

    const timer = setTimeout(() => {
      void (async () => {
        const videoUrl = await extractVideoUrlFromVast(url, controller.signal);
        if (controller.signal.aborted) return;

        if (videoUrl) {
          setVastVideoUrl(videoUrl);
          setVastError(null);
        } else {
          setVastVideoUrl(null);
          setFieldValue('videoCard.aspectRatio', '');
          setFieldValue('videoCard.duration', '');
          setFieldValue('videoCard.thumbnailUrl', '');
          setVastError('Could not extract a video from this VAST URL. Check the tag, CORS access, and try again.');
        }
        setIsVastLoading(false);
      })();
    }, 600);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setIsVastLoading(false);
    };
  }, [values.assetUrl, sourceType]);

  const openAssetDialogForPlacement = (placement: UnifiedDisplayPlacementEntry) => {
    const group =
      channelGroups.find(g => g.placements.some(p => String(p.placementId) === String(placement.placementId))) ?? null;
    const placementId = String(placement.placementId);
    let linkedAssetUrl: string | undefined;
    if (Array.isArray(values.placementAssets)) {
      const row = values.placementAssets.find(a => String(a.placementId) === placementId);
      const u = typeof row?.assetUrl === 'string' ? row.assetUrl.trim() : '';
      if (u) linkedAssetUrl = u;
    }
    assetDialogContextRef.current = { channelGroup: group, placement, linkedAssetUrl };
    setAssetDialogOpen(true);
  };

  const closeAssetDialog = () => {
    setAssetDialogOpen(false);
    assetDialogContextRef.current = null;
  };

  const openVastPlacementDialog = (placement: UnifiedDisplayPlacementEntry) => {
    const group =
      channelGroups.find(g => g.placements.some(p => String(p.placementId) === String(placement.placementId))) ?? null;
    vastPlacementDialogRef.current = { channelGroup: group, placement };
    const existing = Array.isArray(values.placementAssets)
      ? values.placementAssets.find(a => String(a.placementId) === String(placement.placementId))?.assetUrl?.trim() ??
        ''
      : '';
    setVastPlacementDialogTag(existing);
    setVastPlacementDialogOpen(true);
  };

  const closeVastPlacementDialog = () => {
    setVastPlacementDialogOpen(false);
    setVastPlacementDialogTag('');
    setVastPlacementDialogError(null);
    vastPlacementDialogRef.current = null;
  };

  const applyVastTagToPlacement = async () => {
    const placement = vastPlacementDialogRef.current?.placement;
    const tag = vastPlacementDialogTag.trim();
    if (!placement || !tag) return;
    const videoUrl = await extractVideoUrlFromVast(tag);
    if (!videoUrl) {
      setVastPlacementDialogError(
        'Could not extract a video from this VAST URL. Check the tag, CORS access, and try again.',
      );
      return;
    }
    setVastPlacementDialogError(null);
    const assetUrl = tag;
    const current: UnifiedPlacementAssetFormRow[] = Array.isArray(values.placementAssets)
      ? [...values.placementAssets]
      : [];
    const placementId = String(placement.placementId);
    const idx = current.findIndex(a => String(a.placementId) === placementId);
    const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
    if (idx >= 0) {
      current[idx] = {
        ...current[idx],
        assetUrl,
        assetType: EnumDisplayAssetType.ThirdPartyTag,
        isPlacementChecked: true,
      };
    } else {
      current.push({
        placementId,
        assetUrl,
        assetType: EnumDisplayAssetType.ThirdPartyTag,
        isPlacementChecked: true,
        ...placementNameFieldsForApi(placement),
        ...(aspectRatio ? { aspectRatio } : {}),
      });
    }
    setFieldValue('placementAssets', current);
    closeVastPlacementDialog();
  };

  const onNotesClick = (placement: UnifiedDisplayPlacementEntry) => {
    if (sourceType === VideoSourceType.VastTag) {
      openVastPlacementDialog(placement);
    } else {
      openAssetDialogForPlacement(placement);
    }
  };

  const onApplyAssetSelection = (selectedUrl: string) => {
    const url = selectedUrl.trim();
    if (!url) return;

    const placement = assetDialogContextRef.current?.placement;
    if (!placement) return;

    const current: UnifiedPlacementAssetFormRow[] = Array.isArray(values?.placementAssets)
      ? [...values.placementAssets]
      : [];

    const placementId = String(placement.placementId);
    const idx = current.findIndex(a => String(a.placementId) === placementId);

    if (idx >= 0) {
      current[idx] = {
        ...current[idx],
        placementId,
        assetUrl: url,
        isPlacementChecked: true,
        ...placementNameFieldsForApi(placement),
      };
    } else {
      const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
      current.push({
        placementId,
        assetUrl: url,
        isPlacementChecked: true,
        ...placementNameFieldsForApi(placement),
        ...(aspectRatio ? { aspectRatio } : {}),
      });
    }

    setFieldValue('placementAssets', current);
    closeAssetDialog();
  };

  const availableAssetUrls = useMemo(() => {
    const fromUploads = previewFileList.map(f => f.assetUrl);
    const linear = typeof vastVideoUrl === 'string' ? vastVideoUrl.trim() : '';
    if (sourceType === VideoSourceType.VastTag && linear) {
      return [...fromUploads, linear].filter((u, i, arr) => arr.indexOf(u) === i);
    }
    return fromUploads;
  }, [previewFileList, sourceType, vastVideoUrl]);

  const videoFormatHint = UNIFIED_VIDEO_CREATIVE_HELPER.SUPPORTED_FORMAT.map(f => f.replace(/^\./, '')).join(', ');
  const maxMb = UNIFIED_VIDEO_CREATIVE_HELPER.SUPPORTED_SIZE / 1024;

  return (
    <>
      <FormCardLayout
        headerProps={{
          icon: <VideoIcon size={22} />,
          title: 'Creative Upload',
          subTitle: 'Source type, main video upload, technical details, playback options, and companion assets',
        }}
      >
        <div className={styles.container}>
          <CopiedFromWarning />
          <ButtonGroup
            value={VIDEO_SOURCE_OPTIONS.find(o => o.value === sourceType)?.label ?? VIDEO_SOURCE_OPTIONS[0].label}
            buttons={VIDEO_SOURCE_OPTIONS.map(o => ({
              label: o.label,
              disabled: isViewMode || Boolean(o.additionalProps?.disabled),
            }))}
            onChange={(label: string) => {
              const option = VIDEO_SOURCE_OPTIONS.find(o => o.label === label);
              if (!option || option.value === sourceType) return;
              const v = option.value;

              // Stash current mode before switching
              videoTabStashRef.current[sourceType] = {
                thumbnailUrl: vc?.thumbnailUrl ?? '',
                aspectRatio: vc?.aspectRatio ?? '',
                duration: vc?.duration != null ? String(vc.duration) : '',
                assetUrl: typeof values.assetUrl === 'string' ? values.assetUrl : '',
                placementAssets: Array.isArray(values.placementAssets)
                  ? values.placementAssets.map(r => ({ ...r }))
                  : [],
              };

              setFieldValue('videoCard.videoSourceType', v);
              setFieldValue('videoTabStash', { ...videoTabStashRef.current });

              const stash = videoTabStashRef.current[v];
              if (stash) {
                // Restore previously entered data for this mode
                setFieldValue('videoCard.thumbnailUrl', stash.thumbnailUrl);
                setFieldValue('videoCard.aspectRatio', stash.aspectRatio);
                setFieldValue('videoCard.duration', stash.duration);
                setFieldValue('assetUrl', stash.assetUrl);
                setFieldValue('placementAssets', stash.placementAssets);
              } else {
                // First visit to this mode — clear as before
                setFieldValue('videoCard.thumbnailUrl', '');
                setFieldValue('videoCard.aspectRatio', '');
                setFieldValue('videoCard.duration', '');
                setFieldValue('assetUrl', '');
                clearUploadedVideos();
                setPreviewSelectionUrl(null);
                if (Array.isArray(values.placementAssets) && values.placementAssets.length > 0) {
                  setFieldValue('placementAssets', values.placementAssets.map(row => ({ ...row, assetUrl: '' })));
                }
              }
            }}
          />

          <div className={styles.input_container}>
            <div className={styles.input_picker_wrapper}>
              {sourceType === VideoSourceType.Video ? (
                <>
                  <FilePickerDropzone
                    ref={filePickerRef}
                    className={styles.dropzone_fill_height}
                    multiple
                    uploadOnSelect
                    handleFileSelect={handleFileSelect}
                    secondaryTitle={`MP4 H.264 recommended; max ~${maxMb} MB; ${videoFormatHint}`}
                    acceptTypes="video/mp4,video/quicktime,video/webm,video/x-msvideo"
                    disabled={isViewMode}
                  />
                  {isVideoMetadataLoading && (
                    <div className={styles.metadata_loading_row} aria-live="polite">
                      <CircularProgress size={16} />
                      <Typography variant="caption-medium" color="#666">
                        Reading video details…
                      </Typography>
                    </div>
                  )}
                  <div className={styles.file_list_row}>
                    {previewFileList.length > 0 ? (
                      <FileListPreview
                        fileList={previewFileList}
                        onCancelClick={item => {
                          removeUploadedAssetByUrl(item.assetUrl);
                          setFieldValue('videoCard.aspectRatio', '');
                          setFieldValue('videoCard.duration', '');
                        }}
                        onItemClick={item => setPreviewSelectionUrl(item.assetUrl)}
                      />
                    ) : null}
                  </div>
                </>
              ) : (
                <div className={styles.dropzone_grow}>
                  <Field label="VAST tag URL" required fullWidth errorMessage={touched.assetUrl && errors.assetUrl}>
                    <CarterInput
                      id="assetUrl"
                      name="assetUrl"
                      value={typeof values.assetUrl === 'string' ? values.assetUrl : ''}
                      onChange={e => setFieldValue('assetUrl', e.target.value)}
                      placeholder="https://"
                      disabled={isViewMode}
                      width="100%"
                    />
                    <div className={styles.helper_caption}>
                      <Typography variant="caption-medium" color="#666">
                        VAST 4.x preferred; VPAID not recommended. Google sample tags need a numeric correlator (we add
                        one if missing).
                      </Typography>
                    </div>
                  </Field>
                  {isVastLoading && (
                    <div className={styles.metadata_loading_row} aria-live="polite">
                      <CircularProgress size={16} />
                      <Typography variant="caption-medium" color="#666">
                        Fetching video from VAST tag…
                      </Typography>
                    </div>
                  )}
                  {vastVideoUrl && !isVastLoading && (
                    <div className={styles.helper_caption}>
                      <Typography variant="caption-medium" color="#666">
                        Placements below use the resolved linear video for aspect matching and previews. Your saved
                        creative still stores the VAST tag URL as the main asset.
                      </Typography>
                    </div>
                  )}
                  {vastError && !isVastLoading ? (
                    <Typography variant="caption-medium" color={carterColors['red-700']}>
                      {vastError}
                    </Typography>
                  ) : null}
                </div>
              )}

              <div className={styles.meta_row}>
                <Field
                  label="Aspect ratio"
                  required
                  fullWidth
                  errorMessage={vcTouched?.aspectRatio && vcErrors?.aspectRatio}
                >
                  <CarterInput
                    placeholder="16:9"
                    value={vc?.aspectRatio ?? ''}
                    onChange={e => setFieldValue('videoCard.aspectRatio', e.target.value)}
                    disabled={isViewMode || shouldLockAspectRatioAndDuration}
                    width="100%"
                  />
                  <div className={styles.helper_caption}>
                    <Typography variant="caption-medium" color="#666">
                      {sourceType === VideoSourceType.VastTag
                        ? 'Filled automatically from the linear video in your VAST tag when possible'
                        : 'Filled automatically from your video when possible'}
                    </Typography>
                  </div>
                </Field>
                <Field label="Duration" required fullWidth errorMessage={vcTouched?.duration && vcErrors?.duration}>
                  <CarterInput
                    placeholder="0"
                    value={vc?.duration === undefined || vc?.duration === null ? '' : String(vc.duration)}
                    onChange={e => setFieldValue('videoCard.duration', e.target.value)}
                    disabled={isViewMode || shouldLockAspectRatioAndDuration}
                    width="100%"
                    iconProps={{
                      end: [{ icon: <Typography>seconds</Typography> }],
                    }}
                  />
                </Field>
              </div>
            </div>
            {sourceType === VideoSourceType.Video ? (
              <BestPracticesAccordion items={UNIFIED_VIDEO_BEST_PRACTICES} />
            ) : (
              <BestPracticesAccordion items={UNIFIED_VIDEO_VAST_TAG_BEST_PRACTICES} />
            )}
          </div>
          <div className={styles.field_container}>
            <Field label="Skippable" fullWidth>
              <ButtonGroup
                key={`skippable-${String(vc?.skippable)}`}
                defaultValue={vc?.skippable ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                buttons={[
                  { label: BOOLEAN_ENUM.NO, disabled: isViewMode },
                  { label: BOOLEAN_ENUM.YES, disabled: isViewMode },
                ]}
                onChange={(v: string) => setFieldValue('videoCard.skippable', v === BOOLEAN_ENUM.YES)}
              />
              <div className={styles.helper_caption}>
                <Typography variant="caption-medium" color="#666">
                  Skip button at 5 sec if enabled
                </Typography>
              </div>
            </Field>
            <Field label="Sound-off ready?" fullWidth>
              <ButtonGroup
                key={`sound-off-${String(vc?.soundOffReady)}`}
                defaultValue={vc?.soundOffReady ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                buttons={[
                  { label: BOOLEAN_ENUM.NO, disabled: isViewMode },
                  { label: BOOLEAN_ENUM.YES, disabled: isViewMode },
                ]}
                onChange={(v: string) => setFieldValue('videoCard.soundOffReady', v === BOOLEAN_ENUM.YES)}
              />
              <div className={styles.helper_caption}>
                <Typography variant="caption-medium" color="#666">
                  Most social video plays muted
                </Typography>
              </div>
            </Field>
            <Field
              label="Closed captions (SRT/VTT)"
              required={captionsRequiredForAdType}
              fullWidth
              errorMessage={vcTouched?.captionsUrl && vcErrors?.captionsUrl}
            >
              <FilePickerDropzone
                className={styles.small_dropzone}
                uploadOnSelect
                handleFileSelect={urls => {
                  if (urls[0]) setFieldValue('videoCard.captionsUrl', urls[0]);
                }}
                secondaryTitle={
                  captionsRequiredForAdType
                    ? 'Required for CTV; upload .srt or .vtt'
                    : 'Optional for video ads; upload .srt or .vtt'
                }
                acceptTypes=".srt,.vtt,text/plain"
                disabled={isViewMode}
                assetPreview={
                  vc?.captionsUrl
                    ? {
                        url: vc.captionsUrl,
                        assetType: 'other',
                        otherFileName: getFilenameFromUrl(vc.captionsUrl),
                        onClear: isViewMode ? undefined : () => setFieldValue('videoCard.captionsUrl', ''),
                      }
                    : undefined
                }
              />
            </Field>
            <Field
              label="Thumbnail"
              required
              fullWidth
              errorMessage={vcTouched?.thumbnailUrl && vcErrors?.thumbnailUrl}
            >
              <FilePickerDropzone
                className={styles.small_dropzone}
                uploadOnSelect
                handleFileSelect={urls => {
                  if (urls[0]) setFieldValue('videoCard.thumbnailUrl', urls[0]);
                }}
                secondaryTitle={
                  sourceType === VideoSourceType.VastTag
                    ? 'Required; we try to upload a poster from the VAST linear video, or upload your own'
                    : 'Required for video and CTV; supports high-resolution stills'
                }
                acceptTypes="image/*"
                disabled={isViewMode}
                assetPreview={
                  vc?.thumbnailUrl
                    ? {
                        url: vc.thumbnailUrl,
                        assetType: 'image',
                        onClear: isViewMode ? undefined : () => setFieldValue('videoCard.thumbnailUrl', ''),
                      }
                    : undefined
                }
              />
            </Field>
            <Field label="Companion banner" fullWidth>
              <FilePickerDropzone
                className={styles.small_dropzone}
                uploadOnSelect
                handleFileSelect={urls => {
                  if (urls[0]) setFieldValue('videoCard.companionUrl', urls[0]);
                }}
                secondaryTitle="300×250 for non-fullscreen CTV"
                acceptTypes="image/*"
                disabled={isViewMode}
                assetPreview={
                  vc?.companionUrl
                    ? {
                        url: vc.companionUrl,
                        assetType: 'image',
                        onClear: isViewMode ? undefined : () => setFieldValue('videoCard.companionUrl', ''),
                      }
                    : undefined
                }
              />
            </Field>
          </div>
        </div>
      </FormCardLayout>
      <FormCardLayout
        headerProps={{
          icon: <LayoutGrid size={22} />,
          title: 'Manage placements',
          subTitle:
            sourceType === VideoSourceType.VastTag
              ? [
                  'Select placements and link each to the resolved linear video from your VAST tag.',
                  'Use Notes to pick from your pool (uploaded files or the VAST linear asset).',
                ].join(' ')
              : 'Select placements and link each to an uploaded video. Use Notes to pick from your upload pool.',
        }}
      >
        <div className={styles.placements_only}>
          <div className={styles.placement_container}>
            <div className={styles.placement_section}>
              <UnifiedCreativePlacementSelection
                channelGroups={channelGroups}
                placementAssets={values.placementAssets ?? []}
                notesActionEnabled={availableAssetUrls.length > 0}
                placementAssetThumbnailMode="video"
                onChannelToggle={onChannelToggle}
                onPlacementCheck={onPlacementCheck}
                onNotesClick={onNotesClick}
                onPlacementAssetImageClick={setPreviewSelectionUrl}
                {...(sourceType === VideoSourceType.VastTag
                  ? {
                      placementLinkedIcon: <Link size={18} color={carterColors['brand-500']} />,
                      getPlacementActionEnabled: (asset: UnifiedPlacementAssetFormRow | undefined) =>
                        asset?.isPlacementChecked === true,
                    }
                  : {
                      notesActionEnabled: availableAssetUrls.length > 0,
                    })}
              />
            </div>
            <div className={styles.preview_wrapper}>
              <UnifiedCreativePreview url={mainPreviewUrl} type="video" />
            </div>
          </div>
          {!!errors.placementAssets && (
            <div className={styles.error_container}>
              <TriangleAlert size={16} color={carterColors['red-500']} />
              <Typography color={carterColors['red-500']}>{errors.placementAssets}</Typography>
            </div>
          )}
        </div>

        <CarterDrawer anchor="right" open={assetDialogOpen} onClose={closeAssetDialog}>
          <CreativeAssetSelectionDialog
            availableAssets={availableAssetUrls}
            placementWithChannel={assetDialogContextRef.current}
            onClose={closeAssetDialog}
            onApply={onApplyAssetSelection}
            onImportNewAsset={() => filePickerRef.current?.openFilePicker()}
            previewMediaType="video"
            adType={values.adType ?? undefined}
          />
        </CarterDrawer>
      </FormCardLayout>

      <Dialog open={vastPlacementDialogOpen} onClose={closeVastPlacementDialog} fullWidth maxWidth="sm">
        <div className={styles.vast_placement_dialog}>
          <div className={styles.vast_placement_dialog_header}>
            <div>
              <Typography variant="body-large-medium" color={carterColors['text-900']}>
                Set VAST tag URL for placement
              </Typography>
              {vastPlacementDialogRef.current?.placement?.placementName && (
                <Typography variant="body-regular" color={carterColors['text-500']}>
                  {vastPlacementDialogRef.current.placement.placementName}
                </Typography>
              )}
            </div>
            <button type="button" className={styles.vast_placement_dialog_close} onClick={closeVastPlacementDialog}>
              <CloseIcon size={18} />
            </button>
          </div>
          <div className={styles.vast_placement_dialog_body}>
            <textarea
              className={styles.vast_tag_textarea}
              placeholder="Paste VAST tag URL (https://...)"
              value={vastPlacementDialogTag}
              rows={5}
              onChange={e => {
                setVastPlacementDialogTag(e.target.value);
                setVastPlacementDialogError(null);
              }}
            />
            {vastPlacementDialogError && (
              <Typography variant="caption-medium" color={carterColors['red-700']}>
                {vastPlacementDialogError}
              </Typography>
            )}
          </div>
          <div className={styles.vast_placement_dialog_footer}>
            <Button label="Cancel" size="small" variant="text-only" onClick={closeVastPlacementDialog} />
            <Button
              label="Apply"
              size="small"
              disabled={!vastPlacementDialogTag.trim()}
              onClick={() => {
                void applyVastTagToPlacement();
              }}
            />
          </div>
        </div>
      </Dialog>
    </>
  );
};

export default UnifiedVideoForm;
