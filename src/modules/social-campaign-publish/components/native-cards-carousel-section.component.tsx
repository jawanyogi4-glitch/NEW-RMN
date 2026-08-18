import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Typography, carterColors } from 'carter-dsl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HierarchicalMediaPlanAdItem, HierarchicalMediaPlanCreative } from 'types';
import NewEntityChip from '@/components/new-entity-chip';
import { LabelToolTip } from '@/components/tooltip';
import { formatMediaPlanDisplayValue } from '@/common/helpers';
import {
  formatUrlValue,
  resolveCreativePreviewAssetUrl,
  resolveNativeCardsSectionPlacementLabel,
  resolveNativePlacementPreviewSlide,
  resolvePlacementSlideAspectCssValue,
  resolvePlacementSlideFooterLabel,
  type NativeMediaPlanCardView,
} from '../helpers/media-plan-creative-detail.helper';
import styles from '../styles/native-creative-detail.module.scss';
import { CreativePreviewMedia, isLikelyDirectVideoPreviewUrl } from './creative-preview-media.component';

const CARD_GAP_PX = 12;

const CardField = ({ label, value }: { label: string; value?: React.ReactNode }) => {
  const isStringValue = typeof value === 'string';
  const stringValue = isStringValue ? value : '';
  const trimmedValue = stringValue.trim() || '—';

  return (
    <div className={styles.card_field}>
      <Typography variant="label-default" color={carterColors['text-tertiary']}>
        {label}
      </Typography>
      <div className={styles.card_field_value}>
        {isStringValue ? (
          <LabelToolTip label={trimmedValue} trimLength={72} labelClassName={styles.card_field_value_text} />
        ) : (
          <Typography variant="body-strong" color={carterColors['text-primary']}>
            {value ?? '—'}
          </Typography>
        )}
      </div>
    </div>
  );
};

export interface NativeCardsCarouselSectionProps {
  creative: HierarchicalMediaPlanCreative;
  adItem?: HierarchicalMediaPlanAdItem | null;
  cards: NativeMediaPlanCardView[];
  showNewBadge?: boolean;
}

export const NativeCardsCarouselSection: FC<NativeCardsCarouselSectionProps> = ({
  creative,
  adItem,
  cards,
  showNewBadge = false,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const placementLabel = useMemo(() => resolveNativeCardsSectionPlacementLabel(creative, adItem), [creative, adItem]);

  const placementSlide = useMemo(() => resolveNativePlacementPreviewSlide(creative, adItem), [creative, adItem]);

  const previewUrl =
    resolveCreativePreviewAssetUrl(creative) ?? placementSlide?.imageUrl ?? cards.find(c => c.assetUrl)?.assetUrl;

  const updateScrollState = useCallback(() => {
    const track = trackRef.current;
    if (!track) {
      setCanScrollPrev(false);
      setCanScrollNext(false);
      return;
    }
    const { scrollLeft, scrollWidth, clientWidth } = track;
    setCanScrollPrev(scrollLeft > 1);
    setCanScrollNext(scrollLeft + clientWidth < scrollWidth - 1);
  }, []);

  useEffect(() => {
    updateScrollState();
    const track = trackRef.current;
    if (!track) return undefined;
    track.addEventListener('scroll', updateScrollState, { passive: true });
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(track);
    return () => {
      track.removeEventListener('scroll', updateScrollState);
      ro.disconnect();
    };
  }, [cards.length, updateScrollState]);

  const scrollByOneCard = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const firstCard = track.querySelector(`.${styles.card_panel}`) as HTMLElement | null;
    const step = (firstCard?.offsetWidth ?? 220) + CARD_GAP_PX;
    track.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  if (!cards.length) {
    return (
      <div className={styles.empty_state}>
        <Typography variant="label-default" color={carterColors['text-tertiary']}>
          No cards available
        </Typography>
      </div>
    );
  }

  const placementThumb = placementSlide?.imageUrl || previewUrl;
  const aspectStyle = resolvePlacementSlideAspectCssValue(placementSlide);
  const placementFooter = resolvePlacementSlideFooterLabel(placementSlide);

  return (
    <div className={styles.cards_section}>
      <div className={styles.cards_header}>
        <span className={styles.cards_header_title}>
          <Typography variant="body-strong" color={carterColors['text-primary']}>
            {`Cards — ${placementLabel}`}
          </Typography>
        </span>
        <div className={styles.cards_nav} aria-label="Card carousel navigation">
          <button
            type="button"
            className={styles.nav_btn}
            aria-label="Previous card"
            disabled={!canScrollPrev}
            onClick={() => scrollByOneCard(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className={styles.nav_btn}
            aria-label="Next card"
            disabled={!canScrollNext}
            onClick={() => scrollByOneCard(1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className={styles.cards_body}>
        <div className={styles.placement_mini} aria-label="Placement preview">
          {placementThumb ? (
            <div className={styles.placement_mini_thumb} style={aspectStyle ? { aspectRatio: aspectStyle } : undefined}>
              <CreativePreviewMedia
                src={placementThumb}
                className={styles.placement_mini_img}
                controls={isLikelyDirectVideoPreviewUrl(placementThumb)}
              />
            </div>
          ) : (
            <div className={styles.placement_mini_placeholder}>
              <Typography variant="label-small" color={carterColors['text-tertiary']}>
                Native Ad
              </Typography>
            </div>
          )}
          <Typography variant="body-strong" color={carterColors['text-primary']}>
            {placementSlide.title?.trim() || 'Placement'}
          </Typography>
          {placementFooter && placementFooter !== '—' ? (
            <Typography variant="label-default" color={carterColors['text-tertiary']}>
              {placementFooter}
            </Typography>
          ) : null}
        </div>

        <div className={styles.cards_track_wrap}>
          <div className={styles.cards_track} ref={trackRef} role="list">
            {cards.map((card, i) => (
              <div key={`native-card-${card.cardIndex}-${i}`} className={styles.card_panel} role="listitem">
                <div className={styles.card_panel_header}>
                  <Typography variant="body-strong" color={carterColors['text-primary']}>
                    {card.label}
                  </Typography>
                  {showNewBadge ? (
                    <span className={styles.new_badge}>
                      <NewEntityChip label="New" variant="green" size="small" />
                    </span>
                  ) : null}
                </div>

                {card.assetUrl ? (
                  <div className={styles.card_image}>
                    <CreativePreviewMedia
                      src={card.assetUrl}
                      className={styles.card_image_media}
                      controls={isLikelyDirectVideoPreviewUrl(card.assetUrl)}
                    />
                  </div>
                ) : null}

                {card.headline ? <CardField label="Headline" value={card.headline} /> : null}
                {card.description ? <CardField label="Description" value={card.description} /> : null}
                <CardField
                  label="URL"
                  value={card.destinationUrl && card.destinationUrl !== '—' ? formatUrlValue(card.destinationUrl) : '—'}
                />
                <CardField
                  label="CTA"
                  value={card.callToAction ? String(formatMediaPlanDisplayValue(card.callToAction)) : '—'}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
