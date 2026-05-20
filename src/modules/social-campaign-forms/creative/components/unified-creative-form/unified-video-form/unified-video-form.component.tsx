import { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, TriangleAlert, Video as VideoIcon } from 'lucide-react';
import { CarterInput, CarterRadioGroup, Typography, carterColors } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { VideoSourceType } from 'types';
import Field from '@/components/field/field.component';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import FilePickerDropzone, {
  type FilePickerDropzoneHandle,
} from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import FileListPreview from '@/components/file-list-preview/file-list-preview.component';
import MediaService from '@/services/media/media.service';
import { BOOLEAN_ENUM } from '@/common/constants';
import { CircularProgress, Dialog } from '@/lib/material-ui';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { useUnifiedPlacementSelectionActions } from '@/modules/social-campaign-forms/creative/hooks/use-unified-placement-selection-actions.hook';
import { useUnifiedVideoUpload } from '@/modules/social-campaign-forms/creative/hooks/use-unified-video-upload.hook';
import { mergePlacementAssetsForVideoDimensions } from '@/modules/social-campaign-forms/creative/utils/video-placement-aspect-sync.util';
import { extractVideoUrlFromVast } from '@/modules/social-campaign-forms/creative/utils/vast-parser.util';
import { captureJpegPosterFromVideoUrl } from '@/modules/social-campaign-forms/creative/utils/video-poster-from-url.util';
import {
  UNIFIED_VIDEO_BEST_PRACTICES,
  UNIFIED_VIDEO_CREATIVE_HELPER,
} from '@/modules/social-campaign-forms/helpers/constants';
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
import UnifiedCreativePreview from '../common/unified-creative-preview/unified-creative-preview.component';
import styles from './unified-video-form.module.scss';

const VIDEO_SOURCE_OPTIONS = [
  { label: 'Video', value: VideoSourceType.Video },
  { label: 'VAST Tag URL', value: VideoSourceType.VastTag },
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
  const { values, setFieldValue, errors, touched } = useFormikContext<UnifiedCreativeFormInput>();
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

  const vc = values.videoCard;
  const sourceType = vc?.videoSourceType ?? VideoSourceType.Video;
  const vcErrors = errors.videoCard as Record<string, string> | undefined;
  const vcTouched = touched.videoCard as Record<string, boolean> | undefined;
  const captionsRequiredForAdType = values.adType === 'CTV';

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
        if (meta?.durationSeconds) {
          setFieldValue('videoCard.duration', meta.durationSeconds);
        }
        if (meta?.aspectRatio) {
          setFieldValue('videoCard.aspectRatio', meta.aspectRatio);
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
        setFieldValue('placementAssets', placementAssets);
        if (touchedPlacementIds.length > 0) {
          const prevEnabled = new Set((v.displayEnabledPlacementIds ?? []).map(String));
          touchedPlacementIds.forEach(id => prevEnabled.add(id));
          setFieldValue('displayEnabledPlacementIds', Array.from(prevEnabled));
        }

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

  const onNotesClick = (placement: UnifiedDisplayPlacementEntry) => {
    openAssetDialogForPlacement(placement);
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
      current[idx] = { ...current[idx], placementId, assetUrl: url, isPlacementChecked: true };
    } else {
      const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
      current.push({
        placementId,
        assetUrl: url,
        isPlacementChecked: true,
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
        <div className={styles.technical_section}>
          <Field label="Upload options" fullWidth>
            <CarterRadioGroup
              disabled={isViewMode}
              options={VIDEO_SOURCE_OPTIONS}
              radioFirst
              value={sourceType}
              onValueChange={v => {
                if (v === sourceType) return;
                const wasVideo = sourceType === VideoSourceType.Video;
                const wasVast = sourceType === VideoSourceType.VastTag;
                const nowVideo = v === VideoSourceType.Video;
                const nowVast = v === VideoSourceType.VastTag;

                setFieldValue('videoCard.videoSourceType', v);
                setFieldValue('videoCard.thumbnailUrl', '');
                setPreviewSelectionUrl(null);

                if (v !== VideoSourceType.VastTag) {
                  setFieldValue('assetUrl', '');
                }

                if ((wasVideo && nowVast) || (wasVast && nowVideo)) {
                  setFieldValue('videoCard.aspectRatio', '');
                  setFieldValue('videoCard.duration', '');
                  clearUploadedVideos();
                  if (Array.isArray(values.placementAssets) && values.placementAssets.length > 0) {
                    const next = values.placementAssets.map(row => ({
                      ...row,
                      assetUrl: '',
                    }));
                    setFieldValue('placementAssets', next);
                  }
                }
              }}
            />
          </Field>

          {sourceType === VideoSourceType.GeneratedVast && (
            <Typography variant="body-regular" color="#666">
              Generated VAST is configured server-side. Submit other required fields to save this creative.
            </Typography>
          )}
        </div>

        {(sourceType === VideoSourceType.Video || sourceType === VideoSourceType.VastTag) && (
          <>
            <div className={styles.container}>
              <div className={styles.input_container}>
                <div className={styles.input_picker_wrapper}>
                  {sourceType === VideoSourceType.Video ? (
                    <div className={styles.dropzone_grow}>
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
                    </div>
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
                            VAST 4.x preferred; VPAID not recommended. Google sample tags need a numeric correlator (we
                            add one if missing).
                          </Typography>
                        </div>
                      </Field>
                      {isVastLoading ? (
                        <div className={styles.metadata_loading_row} aria-live="polite">
                          <CircularProgress size={16} />
                          <Typography variant="caption-medium" color="#666">
                            Fetching video from VAST tag…
                          </Typography>
                        </div>
                      ) : null}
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
                      {isVideoMetadataLoading && !(sourceType === VideoSourceType.VastTag && isVastLoading) ? (
                        <div className={styles.metadata_loading_row} aria-live="polite">
                          <CircularProgress size={16} />
                          <Typography variant="caption-medium" color="#666">
                            Reading video details…
                          </Typography>
                        </div>
                      ) : null}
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
                  {sourceType === VideoSourceType.Video ? (
                    <div className={styles.file_list_row}>
                      {previewFileList.length > 0 ? (
                        <FileListPreview
                          fileList={previewFileList}
                          onCancelClick={item => {
                            removeUploadedAssetByUrl(item.assetUrl);
                            setFieldValue('videoCard.aspectRatio', '');
                            setFieldValue('videoCard.duration', '');
                            setFieldValue('videoCard.thumbnailUrl', '');
                          }}
                          onItemClick={item => setPreviewSelectionUrl(item.assetUrl)}
                        />
                      ) : null}
                    </div>
                  ) : vastVideoUrl && !isVastLoading ? (
                    <div className={styles.helper_caption}>
                      <Typography variant="caption-medium" color="#666">
                        Placements below use the resolved linear video for aspect matching and previews. Your saved
                        creative still stores the VAST tag URL as the main asset.
                      </Typography>
                    </div>
                  ) : null}
                </div>
                <div className={styles.helper_notes}>
                  {sourceType === VideoSourceType.Video ? (
                    <>
                      <Typography variant="body-semibold" color="#000">
                        Best practices
                      </Typography>
                      <ul>
                        {UNIFIED_VIDEO_BEST_PRACTICES.map(item => (
                          <li key={item}>
                            <Typography variant="body-regular" color="#000">
                              {item}
                            </Typography>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <>
                      <Typography variant="body-semibold" color="#000">
                        VAST tag tips
                      </Typography>
                      <ul>
                        <li>
                          <Typography variant="body-regular" color="#000">
                            Use a tag that returns an inline or wrapped linear MP4 when possible.
                          </Typography>
                        </li>
                        <li>
                          <Typography variant="body-regular" color="#000">
                            Thumbnail is generated from the first frame of the linear file when the CDN allows it
                            (CORS).
                          </Typography>
                        </li>
                      </ul>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className={styles.playback_row}>
              <Field label="Skippable" fullWidth>
                <CarterRadioGroup
                  disabled={isViewMode}
                  options={[
                    { label: BOOLEAN_ENUM.NO, value: BOOLEAN_ENUM.NO },
                    { label: BOOLEAN_ENUM.YES, value: BOOLEAN_ENUM.YES },
                  ]}
                  radioFirst
                  value={vc?.skippable ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                  onValueChange={v => setFieldValue('videoCard.skippable', v === BOOLEAN_ENUM.YES)}
                />
                <div className={styles.helper_caption}>
                  <Typography variant="caption-medium" color="#666">
                    Skip button at 5 sec if enabled
                  </Typography>
                </div>
              </Field>
              <Field label="Sound-off ready?" fullWidth>
                <CarterRadioGroup
                  disabled={isViewMode}
                  options={[
                    { label: BOOLEAN_ENUM.NO, value: BOOLEAN_ENUM.NO },
                    { label: BOOLEAN_ENUM.YES, value: BOOLEAN_ENUM.YES },
                  ]}
                  radioFirst
                  value={vc?.soundOffReady ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                  onValueChange={v => setFieldValue('videoCard.soundOffReady', v === BOOLEAN_ENUM.YES)}
                />
                <div className={styles.helper_caption}>
                  <Typography variant="caption-medium" color="#666">
                    Most social video plays muted
                  </Typography>
                </div>
              </Field>
            </div>

            <div className={styles.assets_grid}>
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
          </>
        )}
      </FormCardLayout>

      {(sourceType === VideoSourceType.Video || sourceType === VideoSourceType.VastTag) && (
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

          <Dialog open={assetDialogOpen} onClose={closeAssetDialog} fullWidth maxWidth="lg">
            <CreativeAssetSelectionDialog
              availableAssets={availableAssetUrls}
              placementWithChannel={assetDialogContextRef.current}
              onClose={closeAssetDialog}
              onApply={onApplyAssetSelection}
              onImportNewAsset={() => filePickerRef.current?.openFilePicker()}
              previewMediaType="video"
            />
          </Dialog>
        </FormCardLayout>
      )}
    </>
  );
};

export default UnifiedVideoForm;
