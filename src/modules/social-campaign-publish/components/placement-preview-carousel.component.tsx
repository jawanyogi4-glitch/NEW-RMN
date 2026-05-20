import { FC, useMemo } from 'react';
import { Typography, Badge, carterColors, Chip } from 'shyftlabs-dsl';
// eslint-disable-next-line max-len
import UnifiedCreativeAudioPreview from '../../social-campaign-forms/creative/components/unified-creative-form/common/unified-creative-audio-preview/unified-creative-audio-preview.component';
import styles from '../styles/placement-preview-carousel.module.scss';
import {
  formatAudioSpotChipLabel,
  resolvePlacementSlideAspectCssValue,
  resolvePlacementSlideFooterLabel,
  type AudioPlacementPublishMeta,
  type PlacementSlideMeta,
} from '../helpers/media-plan-creative-detail.helper';
import {
  CreativePreviewMedia,
  isLikelyDirectAudioPreviewUrl,
  isLikelyDirectVideoPreviewUrl,
} from './creative-preview-media.component';

export interface PlacementPreviewCarouselProps {
  assetUrl?: string | null;
  slides: PlacementSlideMeta[];
  showNewBadge?: boolean;
  /** When true, header copy matches audio creatives (hierarchical media plan). */
  isAudioPlacement?: boolean;
  /** Shown as the audio player title when using the full audio preview card. */
  audioAssetDisplayName?: string;
  /** Duration / skippable chips for audio (from creative dspTranslations + metadata). */
  audioPublishMeta?: AudioPlacementPublishMeta | null;
  /** Hide duration + skippable chips when shown elsewhere (e.g. above main audio player). */
  omitAudioDurationSkippableChips?: boolean;
}

const isPortraitAspect = (cssVal: string | undefined): boolean => {
  if (!cssVal) return false;
  const parts = cssVal.split('/');
  if (parts.length !== 2) return false;
  const w = Number(parts[0]);
  const h = Number(parts[1]);
  return Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0 && w < h;
};

const audioMetaHasChips = (m: AudioPlacementPublishMeta | null | undefined): boolean =>
  Boolean(m && (m.durationSeconds != null || m.skippable !== undefined));

/** Short labels aligned with common Meta-style placement names (reference UI). */
const shortPlacementPreviewTitle = (full: string): string => {
  const t = full.trim();
  if (!t) return t;
  const l = t.toLowerCase();
  if (l.includes('reel')) return 'Reels';
  if (l.includes('story') || l.includes('stories')) return 'Story';
  if (l.includes('feed') && !l.includes('carousel')) return 'Feed';
  return (
    t
      .replace(/^facebook\s+/i, '')
      .replace(/^meta\s+/i, '')
      .replace(/\s+video$/i, '')
      .trim() || t
  );
};

export const PlacementPreviewCarousel: FC<PlacementPreviewCarouselProps> = ({
  assetUrl,
  slides,
  showNewBadge = false,
  isAudioPlacement = false,
  audioAssetDisplayName,
  audioPublishMeta,
  omitAudioDurationSkippableChips = false,
}) => {
  const count = slides.length;

  const hasVideoPlacement = useMemo(
    () => slides.some(s => isLikelyDirectVideoPreviewUrl(s.imageUrl || assetUrl || '')),
    [slides, assetUrl],
  );

  const hasAudioPlacement = useMemo(
    () => isAudioPlacement || slides.some(s => isLikelyDirectAudioPreviewUrl(s.imageUrl || assetUrl || '')),
    [slides, assetUrl, isAudioPlacement],
  );

  const placementPreviewTitle = hasVideoPlacement ? 'Video placement previews' : 'Placement preview';

  /** Chips next to title are duplicated above the main audio player — omit here avoids empty/stale pills. */
  const showCarouselAudioMetaChips =
    !omitAudioDurationSkippableChips &&
    hasAudioPlacement &&
    Boolean(audioPublishMeta && audioMetaHasChips(audioPublishMeta));

  const cardTitleColor = carterColors['text-900'];
  const cardSubtitleColor = carterColors['text-600'];

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerBlock}>
        <div className={styles.header}>
          <div className={styles.headerTitleRow}>
            <span className={styles.titleUpper}>
              <Typography variant="caption-semibold" color={carterColors['text-900']}>
                {placementPreviewTitle}
              </Typography>
            </span>
            {showCarouselAudioMetaChips && audioPublishMeta ? (
              <div className={styles.audioMetaChips} aria-label="Audio spot details">
                {audioPublishMeta.durationSeconds != null ? (
                  <span className={styles.audioMetaChip_duration}>
                    <Typography variant="caption-semibold" color={carterColors['brand-700']}>
                      {formatAudioSpotChipLabel(audioPublishMeta.durationSeconds)}
                    </Typography>
                  </span>
                ) : null}
                {audioPublishMeta.skippable !== undefined ? (
                  <span className={styles.audioMetaChip_skippable}>
                    <Typography variant="caption-semibold" color={carterColors['text-800']}>
                      {audioPublishMeta.skippable ? 'Skippable' : 'Non-skippable'}
                    </Typography>
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
          <Chip
            variant="default"
            label={`${count} ${count === 1 ? 'placement' : 'placements'}`}
            style={{
              fontSize: '12px',
              padding: '2px 8px',
              gap: '8px',
            }}
          />
        </div>
        {hasVideoPlacement ? (
          <div className={styles.subtitle}>
            <Typography variant="caption-regular" color={carterColors['text-600']}>
              — Video frame per placement
            </Typography>
          </div>
        ) : null}
        {hasAudioPlacement && !hasVideoPlacement ? (
          <div className={styles.subtitle}>
            <Typography variant="caption-regular" color={carterColors['text-600']}>
              — Audio clip per placement
            </Typography>
          </div>
        ) : null}
      </div>
      <div className={styles.track} role="list">
        {slides.map((slide, i) => {
          const imageToUse = slide.imageUrl || assetUrl || '';
          const isVideo = isLikelyDirectVideoPreviewUrl(imageToUse);
          const isAudioSlide = Boolean(imageToUse && isLikelyDirectAudioPreviewUrl(imageToUse));
          const aspectStyle = resolvePlacementSlideAspectCssValue(slide);
          const portrait = isPortraitAspect(aspectStyle);
          const thumbStyle = aspectStyle ? ({ aspectRatio: aspectStyle } as const) : undefined;
          const footerLabel = resolvePlacementSlideFooterLabel(slide);

          return (
            <div
              key={`${slide.title}-${i}`}
              className={[
                styles.card,
                portrait && !isAudioSlide ? styles.cardPortrait : '',
                isAudioSlide ? styles.cardAudio : '',
              ]
                .filter(Boolean)
                .join(' ')}
              role="listitem"
            >
              {showNewBadge && (
                <div className={styles.newBadge}>
                  <Badge variant="info" label="New" />
                </div>
              )}
              {imageToUse ? (
                <div className={styles.previewThumbWrap}>
                  <div
                    className={[styles.previewThumb, isAudioSlide ? styles.previewThumbAudio : '']
                      .filter(Boolean)
                      .join(' ')}
                    style={isAudioSlide ? undefined : thumbStyle}
                  >
                    {isAudioSlide ? (
                      <UnifiedCreativeAudioPreview
                        url={imageToUse}
                        variant="default"
                        previewOnly
                        fileName={audioAssetDisplayName?.trim() || shortPlacementPreviewTitle(slide.title) || undefined}
                      />
                    ) : (
                      <CreativePreviewMedia
                        src={imageToUse}
                        className={`${styles.previewImg}${isVideo ? ` ${styles.previewVideo}` : ''}`}
                        controls={isVideo}
                      />
                    )}
                  </div>
                </div>
              ) : (
                <div className={styles.previewPlaceholder} style={thumbStyle}>
                  <Typography variant="caption-regular" color={carterColors['text-500']}>
                    Preview
                  </Typography>
                </div>
              )}
              <div className={styles.cardText}>
                <Typography variant="caption-semibold" color={cardTitleColor}>
                  {shortPlacementPreviewTitle(slide.title)}
                </Typography>
                <Typography variant="caption-regular" color={cardSubtitleColor}>
                  {footerLabel}
                </Typography>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
