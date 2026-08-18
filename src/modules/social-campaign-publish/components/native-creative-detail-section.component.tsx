import { FC, useMemo, useState } from 'react';
import { Typography, carterColors } from 'carter-dsl';
import { HierarchicalMediaPlanAdItem, HierarchicalMediaPlanCreative } from 'types';
import { LabelToolTip } from '@/components/tooltip';
import {
  extractNativeMediaPlanCards,
  getNativeLeadFormFields,
} from '../helpers/media-plan-creative-detail.helper';
import pmStyles from '../styles/publish-media-plan.module.scss';
import styles from '../styles/native-creative-detail.module.scss';
import { NativeCardsCarouselSection } from './native-cards-carousel-section.component';

type NativeDetailTab = 'lead' | 'cards';

const FieldRow = ({ label, value }: { label: string; value?: React.ReactNode }) => (
  <div className={pmStyles.field_item}>
    <Typography variant="label-default" color={carterColors['text-tertiary']}>
      {label}
    </Typography>
    <div className={pmStyles.field_value_cell}>
      {typeof value === 'string' ? (
        <LabelToolTip label={value} trimLength={72} labelClassName={pmStyles.field_value_text} />
      ) : (
        <div className={pmStyles.field_value_rich}>
          <Typography variant="body-strong" color={carterColors['text-primary']}>
            {value}
          </Typography>
        </div>
      )}
    </div>
  </div>
);

export interface NativeCreativeDetailSectionProps {
  creative: HierarchicalMediaPlanCreative;
  adItem?: HierarchicalMediaPlanAdItem | null;
  showNewBadge?: boolean;
}

export const NativeCreativeDetailSection: FC<NativeCreativeDetailSectionProps> = ({
  creative,
  adItem,
  showNewBadge = false,
}) => {
  const { leadCard, generalCards } = useMemo(() => extractNativeMediaPlanCards(creative), [creative]);
  const leadFields = useMemo(
    () => (leadCard ? getNativeLeadFormFields(leadCard) : []),
    [leadCard],
  );

  const hasLeadTab = Boolean(leadCard);
  const hasCardsTab = generalCards.length > 0;
  const showTabBar = hasLeadTab || hasCardsTab;

  const [activeTab, setActiveTab] = useState<NativeDetailTab>(() => (hasLeadTab ? 'lead' : 'cards'));

  const effectiveTab: NativeDetailTab = (() => {
    if (activeTab === 'lead' && hasLeadTab) return 'lead';
    if (activeTab === 'cards' && hasCardsTab) return 'cards';
    if (hasLeadTab) return 'lead';
    return 'cards';
  })();

  if (!hasLeadTab && !hasCardsTab) {
    return (
      <div className={styles.empty_state}>
        <Typography variant="label-small" color={carterColors['text-secondary']}>
          No native card details available
        </Typography>
      </div>
    );
  }

  return (
    <div className={styles.native_detail_root}>
      {showTabBar ? (
        <div className={styles.tabs_row} role="tablist">
          {hasLeadTab ? (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'lead'}
              className={styles.tab_btn}
              data-active={effectiveTab === 'lead'}
              onClick={() => setActiveTab('lead')}
            >
              Lead Form
            </button>
          ) : null}
          {hasCardsTab ? (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'cards'}
              className={styles.tab_btn}
              data-active={effectiveTab === 'cards'}
              onClick={() => setActiveTab('cards')}
            >
              Cards
            </button>
          ) : null}
        </div>
      ) : null}

      <div className={styles.tab_panel} role="tabpanel">
        {effectiveTab === 'lead' && hasLeadTab ? (
          leadFields.length ? (
            <div className={styles.lead_fields}>
              {leadFields.map((field, i) => (
                <FieldRow key={`lead-field-${i}`} label={field.label} value={field.value} />
              ))}
            </div>
          ) : (
            <div className={styles.empty_state}>
              <Typography variant="label-small" color={carterColors['text-secondary']}>
                No lead form fields available
              </Typography>
            </div>
          )
        ) : null}

        {effectiveTab === 'cards' && hasCardsTab ? (
          <NativeCardsCarouselSection
            creative={creative}
            adItem={adItem}
            cards={generalCards}
            showNewBadge={showNewBadge}
          />
        ) : null}
      </div>
    </div>
  );
};
