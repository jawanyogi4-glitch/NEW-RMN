import { FC, useEffect, useMemo, useState } from 'react';
import { Typography, Badge, carterColors } from 'shyftlabs-dsl';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { HierarchicalMediaPlanAdItem, HierarchicalMediaPlanCreative } from 'types';
import { SerializedStyles } from '@emotion/react';
import { toTitleCase } from '@/common/helpers';
import NewEntityChip from '@/components/new-entity-chip';
import { LabelToolTip } from '@/components/tooltip';
// eslint-disable-next-line max-len
import UnifiedCreativeAudioPreview from '../../social-campaign-forms/creative/components/unified-creative-form/common/unified-creative-audio-preview/unified-creative-audio-preview.component';
import pmStyles from '../styles/publish-media-plan.module.scss';
import styles from '../styles/ad-item-creatives-section.module.scss';
import {
  buildAudioCompanionBannerSectionModel,
  buildPlacementNamesByIdForPublish,
  extractAudioPlacementPublishMeta,
  extractCompanionBannerImageUrl,
  extractPlacementSlidesFromCreative,
  formatAudioSpotChipLabel,
  getCreativeDetailFields,
  getHierarchicalCreativeCopyPreviewText,
  isHierarchicalMediaPlanAudioCreative,
  isHierarchicalMediaPlanNativeCreative,
  resolveCreativePreviewAssetUrl,
  type AudioCompanionBannerSectionModel,
  type AudioPlacementPublishMeta,
} from '../helpers/media-plan-creative-detail.helper';
import { AudioCompanionBannerSection } from './audio-companion-banner-section.component';
import { PlacementPreviewCarousel } from './placement-preview-carousel.component';
import { NativeCreativeDetailSection } from './native-creative-detail-section.component';
import { CreativePreviewMedia, isLikelyDirectAudioPreviewUrl } from './creative-preview-media.component';

const isNewEntity = (effectiveStatus: string | null | undefined): boolean => effectiveStatus === 'ADDED';

const creativeKey = (adItemIndex: number, creative: HierarchicalMediaPlanCreative, creativeIndex: number) =>
  `${adItemIndex}-${creative?.id ?? creativeIndex}`;

const getCreativeLanguageFromDsp = (creative: HierarchicalMediaPlanCreative): string | undefined => {
  const dsp = creative?.dspTranslations;
  if (!Array.isArray(dsp)) return undefined;
  for (const row of dsp) {
    if (!row || typeof row !== 'object') continue;
    const r = row as { key?: string; value?: unknown };
    if (r.key !== 'language') continue;
    if (r.value === undefined || r.value === null || r.value === '') return undefined;
    return String(r.value);
  }
  return undefined;
};

/** Ad-item targeting languages (e.g. EN_US) from the media plan snapshot. */
const getLanguagesFromTargetingMetadata = (adItem?: HierarchicalMediaPlanAdItem | null): string | undefined => {
  const raw = adItem?.targetingMetadata?.languages;
  if (!Array.isArray(raw) || !raw.length) return undefined;
  const labels = raw
    .map(l => (typeof l === 'string' ? l.trim() : ''))
    .filter(Boolean);
  return labels.length ? labels.join(', ') : undefined;
};

const resolveSubtitleLanguage = (
  creative: HierarchicalMediaPlanCreative,
  adItem?: HierarchicalMediaPlanAdItem | null
): string | undefined =>
  getLanguagesFromTargetingMetadata(adItem) ?? getCreativeLanguageFromDsp(creative);

const buildSubtitle = (creative: HierarchicalMediaPlanCreative, adItem?: HierarchicalMediaPlanAdItem | null): string => {
  const rawLanguage = resolveSubtitleLanguage(creative, adItem);
  const language = rawLanguage ? rawLanguage.replaceAll('_', ' ') : undefined;
  const parts = [
    creative?.type,
    language,
    creative?.headline,
    Array.isArray(creative?.sizes) ? creative.sizes.filter(Boolean).join(', ') : creative?.sizes,
  ].filter(Boolean) as string[];
  return parts.length ? parts.join(' • ') : '—';
};

const shouldShowAudioPreview = (creative: HierarchicalMediaPlanCreative, previewUrl?: string): boolean =>
  Boolean(previewUrl && (isHierarchicalMediaPlanAudioCreative(creative) || isLikelyDirectAudioPreviewUrl(previewUrl)));

const formatAudioDurationLabel = (seconds?: number): string => {
  if (!seconds || seconds <= 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
};

const FieldRow = ({ label, value }: { label: string; value?: React.ReactNode }) => (
  <div className={pmStyles.field_item}>
    <Typography variant="caption-medium" color={carterColors['text-600']}>
      {label}
    </Typography>
    <div className={pmStyles.field_value_cell}>
      {typeof value === 'string' ? (
        <LabelToolTip label={value} trimLength={72} labelClassName={pmStyles.field_value_text} />
      ) : (
        <div className={pmStyles.field_value_rich}>
          <Typography variant="caption-semibold" color={carterColors['text-900']}>
            {value}
          </Typography>
        </div>
      )}
    </div>
  </div>
);

export interface AdItemCreativesSectionProps {
  adItemIndex: number;
  creatives: HierarchicalMediaPlanCreative[];
  /** Used to resolve placement display names when assets only include placementId. */
  adItem?: HierarchicalMediaPlanAdItem | null;
  expandedCreativeKey: string | null;
  onExpandedCreativeKeyChange: (key: string | null) => void;
}

export const AdItemCreativesSection: FC<AdItemCreativesSectionProps> = ({
  adItemIndex,
  creatives,
  adItem,
  expandedCreativeKey,
  onExpandedCreativeKeyChange,
}) => {
  const expandedCreative = useMemo(() => {
    if (!expandedCreativeKey) return null;
    const idx = creatives.findIndex((c, i) => creativeKey(adItemIndex, c, i) === expandedCreativeKey);
    if (idx < 0) return null;
    return { creative: creatives[idx], index: idx };
  }, [expandedCreativeKey, creatives, adItemIndex]);

  const expandedPreviewUrl = expandedCreative ? resolveCreativePreviewAssetUrl(expandedCreative.creative) : undefined;
  /** Audio creative detail layout (includes placements without a resolved preview URL). */
  const expandedCreativeIsAudio = Boolean(
    expandedCreative && isHierarchicalMediaPlanAudioCreative(expandedCreative.creative),
  );
  /** Playable audio preview block (needs direct audio URL). */
  const expandedPreviewIsAudio =
    expandedCreative && expandedPreviewUrl
      ? shouldShowAudioPreview(expandedCreative.creative, expandedPreviewUrl)
      : false;
  const expandedNativeCopy =
    expandedCreative && !expandedPreviewUrl && isHierarchicalMediaPlanNativeCreative(expandedCreative.creative)
      ? getHierarchicalCreativeCopyPreviewText(expandedCreative.creative)
      : undefined;
  const expandedCreativeIsNative = Boolean(
    expandedCreative && isHierarchicalMediaPlanNativeCreative(expandedCreative.creative),
  );

  const expandedAudioPublishMeta = useMemo((): AudioPlacementPublishMeta | null => {
    if (!expandedCreative?.creative || !expandedCreativeIsAudio) return null;
    return extractAudioPlacementPublishMeta(expandedCreative.creative);
  }, [expandedCreative, expandedCreativeIsAudio]);

  /** When API omits duration, derive spot length from the streamed asset metadata. */
  const [audioFileDurationSec, setAudioFileDurationSec] = useState<number | undefined>();
  useEffect(() => {
    if (!expandedPreviewUrl || !expandedCreativeIsAudio) {
      setAudioFileDurationSec(undefined);
      return undefined;
    }
    const el = document.createElement('audio');
    el.preload = 'metadata';
    const onLoaded = () => {
      const d = el.duration;
      if (Number.isFinite(d) && d > 0 && !Number.isNaN(d)) {
        setAudioFileDurationSec(Math.round(d));
      }
    };
    const onErr = () => setAudioFileDurationSec(undefined);
    el.addEventListener('loadedmetadata', onLoaded);
    el.addEventListener('error', onErr);
    el.src = expandedPreviewUrl;
    return () => {
      el.removeEventListener('loadedmetadata', onLoaded);
      el.removeEventListener('error', onErr);
      el.removeAttribute('src');
      el.load();
    };
  }, [expandedPreviewUrl, expandedCreativeIsAudio]);

  const audioSpotChipSeconds = expandedCreativeIsAudio
    ? expandedAudioPublishMeta?.durationSeconds ?? audioFileDurationSec
    : undefined;

  const expandedAudioMetaLine = useMemo((): string | undefined => {
    if (!expandedCreative?.creative || !expandedCreativeIsAudio) return undefined;
    const firstPlacementLabel = extractPlacementSlidesFromCreative(expandedCreative.creative, {
      placementNamesByPlacementId: buildPlacementNamesByIdForPublish(expandedCreative.creative, adItem),
    })
      .map(slide => slide?.title?.trim())
      .find(label => Boolean(label && label !== 'Placement'));
    const duration = formatAudioDurationLabel(audioSpotChipSeconds);
    return `Audio · ${duration} · ${firstPlacementLabel || 'Audio/Podcast Streamer'}`;
  }, [expandedCreative, expandedCreativeIsAudio, audioSpotChipSeconds, adItem]);

  const expandedCompanionSectionModel = useMemo((): AudioCompanionBannerSectionModel | null => {
    if (!expandedCreative?.creative || !expandedCreativeIsAudio || !expandedAudioPublishMeta) return null;
    return buildAudioCompanionBannerSectionModel(
      expandedCreative.creative,
      expandedAudioPublishMeta,
      audioSpotChipSeconds,
    );
  }, [expandedCreative, expandedCreativeIsAudio, expandedAudioPublishMeta, audioSpotChipSeconds]);

  return (
    <div className={styles.ad_item_section_inner}>
      <div className={styles.creatives_header}>
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          Creatives
        </Typography>
        {creatives.some(c => isNewEntity(c?.effectiveStatus)) && <NewEntityChip label="New" variant="green" />}
      </div>

      <div className={styles.cards_row}>
        {creatives.map((creative, creativeIndex) => {
          const key = creativeKey(adItemIndex, creative, creativeIndex);
          const isOpen = expandedCreativeKey === key;
          const placementSlides = extractPlacementSlidesFromCreative(creative, {
            placementNamesByPlacementId: buildPlacementNamesByIdForPublish(creative, adItem),
          });
          const placementCount = placementSlides.length;
          const cardPreviewUrl = resolveCreativePreviewAssetUrl(creative);
          const cardIsAudioCreative = isHierarchicalMediaPlanAudioCreative(creative);
          const cardHasCompanionBanner = Boolean(extractCompanionBannerImageUrl(creative));
          const cardShowAudio = shouldShowAudioPreview(creative, cardPreviewUrl);
          const cardNativeCopy =
            !cardPreviewUrl && isHierarchicalMediaPlanNativeCreative(creative)
              ? getHierarchicalCreativeCopyPreviewText(creative)
              : undefined;

          return (
            <div
              key={key}
              className={styles.summary_card}
              data-selected={isOpen}
              onClick={e => {
                e.stopPropagation();
                onExpandedCreativeKeyChange(isOpen ? null : key);
              }}
            >
              <div className={styles.summary_card_header}>
                <div className={styles.summary_card_title_row}>
                  <div className={styles.summary_card_heading}>
                    <Typography variant="caption-semibold" color={carterColors['text-800']}>
                      {`Creative ${creativeIndex + 1}`}
                    </Typography>
                  </div>
                  {isNewEntity(creative?.effectiveStatus) && <NewEntityChip label="New" variant="green" size="small" />}
                </div>
              </div>

              {cardPreviewUrl ? (
                cardShowAudio ? (
                  <div className={styles.thumb_audio} onClick={e => e.stopPropagation()} role="presentation">
                    <UnifiedCreativeAudioPreview
                      url={cardPreviewUrl}
                      variant="default"
                      previewOnly
                      fileName={creative?.name ?? undefined}
                    />
                  </div>
                ) : (
                  <div className={styles.thumb}>
                    <CreativePreviewMedia src={cardPreviewUrl} className={styles.thumb_img} videoPointerEventsNone />
                  </div>
                )
              ) : cardNativeCopy ? (
                <div className={styles.thumb_native_copy}>
                  <div className={styles.thumb_native_copy_text}>
                    <LabelToolTip
                      label={cardNativeCopy}
                      trimLength={120}
                      labelClassName={styles.native_copy_tooltip_text}
                    />
                  </div>
                </div>
              ) : (
                <div className={styles.thumb_placeholder}>
                  <Typography variant="caption-regular" color={carterColors['text-500']}>
                    No preview
                  </Typography>
                </div>
              )}

              <div className={styles.meta}>
                <div className={styles.ellipsis}>
                  <LabelToolTip
                    label={creative?.name || '—'}
                    trimLength={36}
                    labelClassName={styles.creative_card_name}
                  />
                </div>
                <Typography variant="caption-regular" color={carterColors['text-600']}>
                  {toTitleCase(creative?.type ?? '')}
                </Typography>
                <div className={styles.placement_count_badge}>
                  {cardIsAudioCreative ? (
                    <Badge
                      variant="secondary"
                      customStyle={
                        {
                          padding: '4px 10px',
                          fontWeight: 600,
                          backgroundColor: carterColors['orange-200'],
                          color: carterColors['orange-700'],
                        } as unknown as SerializedStyles
                      }
                      label={cardHasCompanionBanner ? 'Audio + Companion' : 'Audio'}
                    />
                  ) : (
                    <Badge
                      variant="secondary"
                      customStyle={
                        {
                          padding: '4px 8px',
                        } as unknown as SerializedStyles
                      }
                      label={`${placementCount} ${placementCount === 1 ? 'Placement' : 'Placements'}`}
                    />
                  )}
                </div>
              </div>

              <button
                type="button"
                className={styles.toggle_footer}
                onClick={e => {
                  e.stopPropagation();
                  onExpandedCreativeKeyChange(isOpen ? null : key);
                }}
              >
                {isOpen ? (
                  <ChevronUp size={16} color={carterColors['brand-600']} />
                ) : (
                  <ChevronDown size={16} color={carterColors['brand-600']} />
                )}
                <Typography variant="body-semibold" color={carterColors['text-800']}>
                  {isOpen ? 'Hide Details' : 'View Details'}
                </Typography>
              </button>
            </div>
          );
        })}
      </div>

      {expandedCreative && (
        <div className={styles.detail_panel}>
          <div className={styles.detail_header}>
            <div className={styles.detail_header_main}>
              <span className={pmStyles.level_chip}>Creative</span>
              <div className={styles.detail_header_text}>
                <LabelToolTip
                  label={expandedCreative.creative?.name || 'Creative'}
                  trimLength={56}
                  labelClassName={styles.detail_creative_name}
                />
                <Typography variant="caption-regular" color={carterColors['text-700']}>
                  {buildSubtitle(expandedCreative.creative, adItem)}
                </Typography>
              </div>
            </div>
            <button
              type="button"
              className={styles.close_btn}
              aria-label="Close details"
              onClick={e => {
                e.stopPropagation();
                onExpandedCreativeKeyChange(null);
              }}
            >
              <X size={18} />
            </button>
          </div>

          <div className={styles.detail_body} data-native={expandedCreativeIsNative ? 'true' : undefined}>
            {expandedCreativeIsAudio ? (
              <>
                <div className={styles.detail_fields}>
                  {getCreativeDetailFields(expandedCreative.creative).map((field, i) => (
                    <FieldRow key={`detail-field-${i}`} label={field.label} value={field.value} />
                  ))}
                </div>
                <div className={styles.audio_publish_preview_section}>
                  <div className={styles.audio_publish_preview_header}>
                    <span className={styles.audio_publish_preview_title}>
                      <Typography variant="caption-semibold" color={carterColors['text-900']}>
                        Placement preview
                      </Typography>
                    </span>
                    <div className={styles.audio_publish_preview_chips} aria-label="Audio placement details">
                      {audioSpotChipSeconds != null && audioSpotChipSeconds > 0 ? (
                        <span className={styles.audio_publish_chip_duration}>
                          <Typography variant="caption-semibold" color={carterColors['orange-700']}>
                            {formatAudioSpotChipLabel(audioSpotChipSeconds)}
                          </Typography>
                        </span>
                      ) : null}
                      {expandedAudioPublishMeta?.skippable !== undefined ? (
                        <span className={styles.audio_publish_chip_skip}>
                          <Typography variant="caption-semibold" color={carterColors['text-800']}>
                            {expandedAudioPublishMeta.skippable ? 'Skippable' : 'Non-skippable'}
                          </Typography>
                        </span>
                      ) : null}
                    </div>
                  </div>
                  {expandedPreviewIsAudio && expandedPreviewUrl ? (
                    <div
                      className={`${styles.asset_preview_audio_publish} ${styles.asset_preview_playable}`}
                      onClick={e => e.stopPropagation()}
                      role="presentation"
                    >
                      <UnifiedCreativeAudioPreview
                        url={expandedPreviewUrl}
                        variant="publish"
                        fileName={expandedCreative.creative?.name ?? undefined}
                        metaLine={expandedAudioMetaLine}
                      />
                    </div>
                  ) : null}
                  {expandedCompanionSectionModel ? (
                    <AudioCompanionBannerSection model={expandedCompanionSectionModel} />
                  ) : null}
                </div>
              </>
            ) : expandedCreativeIsNative ? (
              <NativeCreativeDetailSection
                creative={expandedCreative.creative}
                adItem={adItem}
                showNewBadge={isNewEntity(expandedCreative.creative?.effectiveStatus)}
              />
            ) : (
              <>
                {expandedNativeCopy ? (
                  <div className={styles.asset_preview_native_copy}>
                    <Typography variant="caption-semibold" color={carterColors['text-800']}>
                      Ad preview (copy)
                    </Typography>
                    <div className={styles.native_copy_body}>
                      <LabelToolTip
                        label={expandedNativeCopy}
                        trimLength={240}
                        labelClassName={styles.native_copy_tooltip_text}
                      />
                    </div>
                  </div>
                ) : null}

                <div className={styles.detail_fields}>
                  {getCreativeDetailFields(expandedCreative.creative).map((field, i) => (
                    <FieldRow key={`detail-field-${i}`} label={field.label} value={field.value} />
                  ))}
                </div>

                <PlacementPreviewCarousel
                  assetUrl={expandedPreviewUrl}
                  slides={extractPlacementSlidesFromCreative(expandedCreative.creative, {
                    placementNamesByPlacementId: buildPlacementNamesByIdForPublish(expandedCreative.creative, adItem),
                  })}
                  showNewBadge={isNewEntity(expandedCreative.creative?.effectiveStatus)}
                  isAudioPlacement={false}
                  audioAssetDisplayName={expandedCreative.creative?.name ?? undefined}
                  audioPublishMeta={null}
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
