import { FC, ReactNode, useMemo, useState } from 'react';
import useSWR from 'swr';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { IabVariableCategory, OffsiteVariable, UnifiedCreative } from 'types';
import Hyperlink from '@/components/hyperlink/hyperlink.component';
import { CALL_TO_ACTIONS_OPTIONS } from '@/common/picker-options';
import OffsiteNativeCreativeService from '@/services/unified-creatives/offsite-native-ad.services';
import {
  buildNativeLeadFormSections,
  extractNativeCreativeCards,
  isVideoUrl,
  type LeadFormField,
  type NativeCardDetailView,
} from '@/modules/social-campaign-details/helpers/native-creative-preview.helper';
import styles from './unified-native-creative-detail-section.module.scss';

type NativeDetailTab = 'lead' | 'cards';

interface UnifiedNativeCreativeDetailSectionProps {
  creative: UnifiedCreative;
  ctaLabel?: string;
}

function formatCtaLabel(cardCta: string | undefined, fallbackLabel?: string): string {
  if (cardCta) {
    const option = CALL_TO_ACTIONS_OPTIONS.find(opt => opt.value === cardCta);
    if (option?.label) return option.label;
    return cardCta;
  }
  return fallbackLabel ?? '—';
}

const FieldValue: FC<{ value: ReactNode }> = ({ value }) => {
  if (typeof value === 'string') {
    if (value.startsWith('http://') || value.startsWith('https://')) {
      return <Hyperlink target="_blank" label={value} url={value} />;
    }
    return (
      <Typography variant="caption-semibold" color={carterColors['text-900']}>
        {value || '—'}
      </Typography>
    );
  }
  return (
    <Typography variant="caption-semibold" color={carterColors['text-900']}>
      {value ?? '—'}
    </Typography>
  );
};

const formatLeadFieldLabel = (label: string): string => (label.endsWith(':') ? label : `${label}:`);

const LeadFormFieldRow: FC<{ field: LeadFormField }> = ({ field }) => (
  <div className={styles.lead_field_group}>
    <div className={styles.lead_field_row}>
      <div className={styles.lead_field_label}>
        <Typography variant="caption-medium" color={carterColors['text-600']}>
          {formatLeadFieldLabel(field.label)}
        </Typography>
      </div>
      <div className={styles.lead_field_value}>
        <FieldValue value={field.value} />
      </div>
    </div>
    {field.subFields?.length ? (
      <div className={styles.lead_sub_fields}>
        {field.subFields.map(sub => (
          <div key={sub.label} className={styles.lead_field_row}>
            <div className={styles.lead_field_label}>
              <Typography variant="caption-regular" color={carterColors['text-500']}>
                {formatLeadFieldLabel(sub.label)}
              </Typography>
            </div>
            <div className={styles.lead_field_value}>
              <FieldValue value={sub.value} />
            </div>
          </div>
        ))}
      </div>
    ) : null}
  </div>
);

const CardFieldRow: FC<{ label: string; value: ReactNode }> = ({ label, value }) => (
  <div className={styles.card_field}>
    <Typography variant="caption-regular" color={carterColors['text-600']}>
      {label}
    </Typography>
    <FieldValue value={value} />
  </div>
);

const GeneralCardPanel: FC<{ card: NativeCardDetailView; ctaLabel?: string }> = ({ card, ctaLabel }) => {
  const fields = [
    { label: 'Headline:', value: card.headline },
    { label: 'Description:', value: card.description },
    { label: 'URL:', value: card.destinationUrl },
    { label: 'CTA:', value: formatCtaLabel(card.callToAction, ctaLabel) },
  ];

  return (
    <div className={styles.card_panel}>
      <div className={styles.card_image}>
        {card.imageUrl ? (
          isVideoUrl(card.imageUrl) ? (
            <video src={card.imageUrl} autoPlay loop playsInline muted />
          ) : (
            <img src={card.imageUrl} alt={card.headline ?? card.label} />
          )
        ) : (
          <div className={styles.card_image_placeholder}>
            <Typography variant="caption-regular" color={carterColors['text-500']}>
              No image
            </Typography>
          </div>
        )}
      </div>
      <div className={styles.card_content}>
        <div className={styles.header}>
          <Typography variant="caption-semibold" color={carterColors['brand-600']}>
            {card.label}
          </Typography>
        </div>
        <div className={styles.details}>
          {fields.map(field => (
            <CardFieldRow key={field.label} label={field.label} value={field.value} />
          ))}
        </div>
      </div>
    </div>
  );
};

const UnifiedNativeCreativeDetailSection: FC<UnifiedNativeCreativeDetailSectionProps> = ({ creative, ctaLabel }) => {
  const offsiteService = useMemo(() => new OffsiteNativeCreativeService(), []);

  const { leadCard, generalCards } = useMemo(() => extractNativeCreativeCards(creative), [creative]);

  const { data: iabLeadVariables } = useSWR('offsite-iab-variables:LEAD:drawer', () =>
    offsiteService.getOffsiteVariables({ category: IabVariableCategory.Lead }, { silent: true }),
  );

  const leadSections = useMemo(
    () => (leadCard ? buildNativeLeadFormSections(leadCard, iabLeadVariables as unknown as OffsiteVariable[]) : []),
    [leadCard, iabLeadVariables],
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
      <div className={styles.container}>
        <div className={styles.empty_state}>
          <Typography variant="caption-regular" color={carterColors['text-600']}>
            No native card details available
          </Typography>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {(hasLeadTab || hasCardsTab) && (
        <>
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

          <div className={styles.native_preview_container}>
            <div className={styles.native_detail_root}>
              <div className={styles.tab_panel} role="tabpanel">
                {effectiveTab === 'lead' && hasLeadTab ? (
                  leadSections.length ? (
                    <div className={styles.lead_sections}>
                      {leadSections.map(section => (
                        <div key={section.title} className={styles.lead_section}>
                          <div className={styles.lead_section_title}>
                            <Typography variant="body-large-semibold" color={carterColors['text-800']}>
                              {section.title}
                            </Typography>
                          </div>
                          <div className={styles.lead_section_fields}>
                            {section.fields.map((field, index) => (
                              <LeadFormFieldRow key={`${section.title}-${field.label}-${index}`} field={field} />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className={styles.empty_state}>
                      <Typography variant="caption-regular" color={carterColors['text-600']}>
                        No lead form fields available
                      </Typography>
                    </div>
                  )
                ) : null}

                {effectiveTab === 'cards' && hasCardsTab ? (
                  <div className={styles.cards_grid}>
                    {generalCards.map(card => (
                      <GeneralCardPanel key={`${card.cardIndex}-${card.label}`} card={card} ctaLabel={ctaLabel} />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default UnifiedNativeCreativeDetailSection;
