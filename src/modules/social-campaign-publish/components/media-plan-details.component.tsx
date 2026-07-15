import { CarterAccordion, carterColors, Typography, Chip } from 'shyftlabs-dsl';
import {
  ChannelCode,
  HierarchicalMediaPlanSaveResult,
  HierarchicalMediaPlanAdItem,
  HierarchicalMediaPlanCreative,
} from 'types';
import { useState, useRef, useEffect } from 'react';
import { formatMediaPlanDisplayValue, numericHelper } from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { budgetDivideByHundred } from '@/common/social.helper';
import NewEntityChip from '@/components/new-entity-chip';
import { LabelToolTip } from '@/components/tooltip';
import styles from '../styles/publish-media-plan.module.scss';
import ExpandableList from './expandable-list.component';
import { AdItemCreativesSection } from './ad-item-creatives-section.component';

interface IMediaPlanDetails {
  mediaPlan: HierarchicalMediaPlanSaveResult;
  type: ChannelCode;
}

interface DspTranslation {
  key: string;
  value: any;
  type: string;
  valueType: string;
}

// Helper function to convert camelCase to readable format
const camelCaseToReadable = (str: string): string => {
  return str
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, match => match.toUpperCase())
    .trim();
};

const isNewEntity = (effectiveStatus: string | null | undefined): boolean => {
  return effectiveStatus === 'ADDED';
};

const FieldItem = ({ label, value, variant }: { label: string; value?: React.ReactNode; variant?: 'horizontal' }) => {
  return (
    <div className={variant === 'horizontal' ? styles.field_item_horizontal : styles.field_item}>
      <Typography variant="caption-medium" color={carterColors['text-600']}>
        {label}
      </Typography>
      <div className={styles.field_value_cell}>
        {typeof value === 'string' ? (
          <LabelToolTip label={value} trimLength={40} labelClassName={styles.field_value_text} />
        ) : (
          <div className={styles.field_value_rich}>
            <Typography variant="caption-semibold" color={carterColors['text-900']}>
              {value}
            </Typography>
          </div>
        )}
      </div>
    </div>
  );
};

const getCampaignObjectiveKey = (type: string) => {
  switch (type) {
    case ChannelCode.Tiktok:
      return 'Objective Type:';
    case ChannelCode.YahooDsp:
      return 'Goal Type:';
    case ChannelCode.Snapchat:
      return 'Objective V2.type:';
    default:
      return 'Objective:';
  }
};

const getCampaignObjectiveValue = (
  campaign: { objective?: string | null },
  type: ChannelCode,
  campaignFields: { label: string; value: React.ReactNode }[],
): React.ReactNode => {
  if (campaign?.objective) {
    return formatMediaPlanDisplayValue(campaign.objective);
  }

  const campaignObjectiveKey = getCampaignObjectiveKey(type);
  const fromDspFields = campaignFields.find(f => f.label === campaignObjectiveKey)?.value;
  if (fromDspFields && fromDspFields !== '-') {
    return fromDspFields;
  }

  return '-';
};

const MediaPlanDetails = ({ mediaPlan, type }: IMediaPlanDetails) => {
  const [openAccordions, setOpenAccordions] = useState<Set<string>>(new Set());
  const [expandedCreativeKey, setExpandedCreativeKey] = useState<string | null>(null);
  const [openCampaignAccordions, setOpenCampaignAccordions] = useState<Set<string>>(new Set());
  const accordionRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const prevOpenAccordions = useRef<Set<string>>(new Set());
  const isInitialLoad = useRef<boolean>(true);
  const hasAutoOpenedFirstCampaign = useRef<boolean>(false);

  // Get ALL campaigns for this DSP (not just the first one)
  const campaignsForDsp = mediaPlan?.campaigns?.filter(campaign => campaign?.dspCode === type) || [];

  // Auto-open the first campaign accordion on initial load
  useEffect(() => {
    if (!hasAutoOpenedFirstCampaign.current && campaignsForDsp.length > 0) {
      const firstCampaign = campaignsForDsp[0];
      const firstCampaignKey = `campaign-${firstCampaign?.id || 0}`;
      setOpenCampaignAccordions(new Set([firstCampaignKey]));
      hasAutoOpenedFirstCampaign.current = true;
    }
  }, [campaignsForDsp]);

  useEffect(() => {
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      prevOpenAccordions.current = new Set(openAccordions);
      return;
    }

    const newlyOpened = Array.from(openAccordions).filter(key => !prevOpenAccordions.current.has(key));

    newlyOpened.forEach(key => {
      const accordionElement = accordionRefs.current[key];
      if (accordionElement) {
        setTimeout(() => {
          const rect = accordionElement.getBoundingClientRect();
          const absoluteY = rect.top + window.scrollY;

          window.scrollTo({
            top: absoluteY,
            behavior: 'smooth',
          });
        }, 225);
      }
    });

    prevOpenAccordions.current = new Set(openAccordions);
  }, [openAccordions]);

  const getCampaignFieldsFromDsp = (campaign: any) => {
    const dspTranslations = (campaign?.dspTranslations || []) as DspTranslation[];
    const fields: any[] = [];

    const campaignTranslations = dspTranslations.filter(translation => translation.type === 'OTHER');

    campaignTranslations.forEach(translation => {
      const { key, value, valueType } = translation;
      if (value !== undefined && value !== null && value !== '') {
        const label = camelCaseToReadable(key);

        // Handle arrays FIRST
        if (Array.isArray(value)) {
          if (value.length === 0) {
            fields.push({
              label: `${label}:`,
              value: '-',
            });
          } else {
            // Check if it's a geolocation array (check first item to be safe)
            const firstItem = value[0];
            const isGeoArray =
              firstItem &&
              typeof firstItem === 'object' &&
              (firstItem.countryCode ||
                firstItem.region ||
                firstItem.city ||
                firstItem.country ||
                firstItem.state ||
                key.toLowerCase().includes('geo'));

            if (isGeoArray) {
              const formatGeo = (geo: any): string => {
                if (!geo || typeof geo !== 'object') return String(geo);
                const parts: string[] = [];
                if (geo.city) parts.push(geo.city);
                if (geo.region) parts.push(geo.region);
                else if (geo.state) parts.push(geo.state);
                if (geo.countryCode) parts.push(geo.countryCode);
                else if (geo.country) parts.push(geo.country);
                return parts.length > 0 ? parts.join(', ') : 'Unknown location';
              };
              fields.push({
                label: `${label}:`,
                value: <ExpandableList items={value} formatItem={formatGeo} maxInitialItems={3} />,
              });
            } else {
              fields.push({
                label: `${label}:`,
                value: <ExpandableList items={value} formatItem={formatMediaPlanDisplayValue} maxInitialItems={3} />,
              });
            }
          }
        } else if (typeof value === 'object' && value !== null) {
          // Handle object values by expanding them into individual fields
          Object.keys(value).forEach(subKey => {
            const subValue = value[subKey];
            const subLabel = camelCaseToReadable(subKey);
            const displayValue =
              subValue === null || subValue === undefined || subValue === ''
                ? '-'
                : formatMediaPlanDisplayValue(subValue);

            fields.push({
              label: `${subLabel}:`,
              value: displayValue,
            });
          });
        } else {
          let formattedValue = value;

          // Use valueType to determine formatting
          if (valueType === 'CURRENCY' && typeof value === 'number') {
            const budgetValue = budgetDivideByHundred(value);
            formattedValue = numericHelper(budgetValue, { append: '$', includeZero: true });
          } else if (valueType === 'DATE') {
            formattedValue = (
              <DateTime
                date={value || ''}
                dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
                hideTime
                dateStyle={{
                  variant: 'caption-semibold',
                  color: carterColors['text-900'],
                }}
              />
            );
          } else if (valueType === 'BOOLEAN' || typeof value === 'boolean') {
            formattedValue = value ? 'Yes' : 'No';
          } else {
            formattedValue = formatMediaPlanDisplayValue(value);
          }
          fields.push({
            label: `${label}:`,
            value: ['Currency', 'Time Zone', 'Timezone'].includes(label) ? value : formattedValue,
          });
        }
      }
    });

    return fields;
  };

  const getBidBudgetFieldsFromDsp = (adItem: HierarchicalMediaPlanAdItem) => {
    const dspTranslations = (adItem?.dspTranslations || []) as DspTranslation[];
    const fields: any[] = [];

    const bidBudgetTranslations = dspTranslations.filter(translation => translation.type === 'BID_AND_BUDGET');

    bidBudgetTranslations.forEach(translation => {
      const { key, value, valueType } = translation;
      if (value !== undefined && value !== null && value !== '') {
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          Object.keys(value).forEach(subKey => {
            const subValue = value[subKey];
            const subLabel = camelCaseToReadable(subKey);

            let displayValue = subValue === null || subValue === undefined || subValue === '' ? '-' : subValue;
            if (typeof subValue === 'number') {
              const budgetValue = budgetDivideByHundred(subValue);
              displayValue = numericHelper(budgetValue, { append: '$', includeZero: true });
            } else if (displayValue !== '-') {
              displayValue = subLabel === 'Currency' ? displayValue : formatMediaPlanDisplayValue(displayValue);
            }

            fields.push({
              label: `${subLabel}:`,
              value: displayValue,
            });
          });
        } else {
          const label = camelCaseToReadable(key);
          let formattedValue = value;

          if (typeof value === 'number') {
            if (valueType === 'CURRENCY') {
              const budgetValue = budgetDivideByHundred(value);
              formattedValue = numericHelper(budgetValue, { append: '$', includeZero: true });
            } else {
              formattedValue = value;
            }
          } else if (valueType === 'STRING' && typeof value === 'string') {
            // Keep STRING valueType as-is (uppercase handling removed)
            formattedValue = formatMediaPlanDisplayValue(value);
          } else {
            formattedValue = formatMediaPlanDisplayValue(value);
          }

          fields.push({
            label: `${label}:`,
            value: ['Pacing Strategy', 'Bidding Strategy'].includes(label) ? value : formattedValue,
          });
        }
      }
    });

    return fields;
  };

  const getTargetingFieldsFromDsp = (adItem: HierarchicalMediaPlanAdItem) => {
    const dspTranslations = (adItem?.dspTranslations || []) as DspTranslation[];
    const fields: any[] = [];

    const targetingTranslations = dspTranslations.filter(translation => translation.type === 'TARGETING');

    // Generic geolocation formatter that handles multiple data structures
    const formatGeolocation = (geo: any): string => {
      if (!geo) return 'Unknown location';
      if (typeof geo === 'string') return geo;
      if (typeof geo !== 'object') return String(geo);

      if (geo.value && typeof geo.value === 'string') {
        return geo.value;
      }

      const locationFieldSets = [
        ['adItem_geolocation_city', 'adItem_geolocation_state', 'adItem_geolocation_country'],
        ['adItem_city', 'adItem_state', 'adItem_country'],
        ['city', 'state', 'country', 'zipcode'],
      ];

      const parts: string[] = locationFieldSets
        .flatMap(fields => fields.map(field => geo[field]).filter(Boolean))
        .filter((_, index) => index < 4);

      if (parts.length > 0) {
        let result = parts.join(', ');
        if (geo.rangeInKms) {
          result += ` (within ${geo.rangeInKms} km)`;
        }
        return result;
      }

      return geo.name || geo.displayName || '--';
    };

    // Check if an object is a geolocation object
    const isGeolocationObject = (item: any): boolean => {
      if (!item || typeof item !== 'object') return false;

      const geoKeys = [
        'country',
        'city',
        'state',
        'adItem_country',
        'adItem_geolocation_country',
        'adItem_geolocation_state',
        'adItem_geolocation_city',
      ];

      return geoKeys.some(key => key in item) || item.type === 'geo' || typeof item.value === 'string';
    };

    targetingTranslations.forEach(translation => {
      const { key, value } = translation;
      if (value === undefined || value === null || value === '' || key === 'targetingMetadata') {
        return;
      }

      const label = camelCaseToReadable(key);
      let formattedValue: React.ReactNode = value;

      if (Array.isArray(value)) {
        const isGeolocationArray = value.some(isGeolocationObject);
        const formatter = isGeolocationArray ? formatGeolocation : formatMediaPlanDisplayValue;
        formattedValue = <ExpandableList items={value} formatItem={formatter} maxInitialItems={3} />;
      } else if (typeof value === 'object') {
        Object.entries(value).forEach(([subKey, subValue]) => {
          const subLabel = camelCaseToReadable(subKey);
          const displayValue =
            subValue === null || subValue === undefined || subValue === ''
              ? '-'
              : formatMediaPlanDisplayValue(subValue);

          fields.push({
            label: `${subLabel}:`,
            value: displayValue,
          });
        });
        return;
      } else {
        formattedValue = formatMediaPlanDisplayValue(value);
      }

      fields.push({
        label: `${label}:`,
        value: formattedValue,
      });
    });

    return fields;
  };

  const getCreativesForAdItem = (adItem: HierarchicalMediaPlanAdItem) => adItem?.creatives || [];

  // Render a single campaign accordion
  const renderCampaignAccordion = (campaign: any, campaignIndex: number) => {
    const adItemData = campaign?.adItems || [];
    const totalCreatives = adItemData.reduce((sum: number, adItem: any) => sum + (adItem?.creatives?.length || 0), 0);
    const campaignFields = getCampaignFieldsFromDsp(campaign);
    const campaignObjective = getCampaignObjectiveValue(campaign, type, campaignFields);
    const campaignKey = `campaign-${campaign?.id || campaignIndex}`;
    const isCampaignOpen = openCampaignAccordions.has(campaignKey);
    const isFirstCampaign = campaignIndex === 0;
    const campaignIsNew = isNewEntity((campaign as { effectiveStatus?: string | null }).effectiveStatus);
    const campaignAccordionHeaderBg = campaignIsNew ? carterColors['green-200'] : carterColors['brand-100'];

    return (
      <div key={campaignKey} className={styles.campaign_accordion_wrapper} data-open={isCampaignOpen}>
        <CarterAccordion
          title={
            <div className={styles.campaign_accordion_title}>
              {/* Left side */}
              <div className={styles.campaign_title_left}>
                <span className={styles.level_chip}>Campaign</span>
                <div className={styles.campaign_title_name_wrap}>
                  <LabelToolTip
                    label={campaign?.name || 'Campaign'}
                    trimLength={48}
                    labelClassName={styles.campaign_name_header}
                  />
                </div>
                {campaign?.campaignId && (
                  <span className={styles.campaign_id_shrink}>
                    <Typography variant="body-regular" color={carterColors['text-600']}>
                      {campaign?.campaignId}
                    </Typography>
                  </span>
                )}
              </div>

              {/* Right side metrics + New */}
              <div className={styles.campaign_title_right}>
                <div className={styles.campaign_title_metrics}>
                  <div className={styles.campaign_metric_item}>
                    <Typography variant="caption-regular" color={carterColors['text-600']}>
                      Objective
                    </Typography>
                    <Typography variant="caption-semibold" color={carterColors['text-900']}>
                      {campaignObjective}
                    </Typography>
                  </div>
                  <div className={styles.campaign_metric_item}>
                    <Typography variant="caption-regular" color={carterColors['text-600']}>
                      Ad Items
                    </Typography>
                    <Typography variant="caption-semibold" color={carterColors['text-900']}>
                      {adItemData.length}
                    </Typography>
                  </div>
                  <div className={styles.campaign_metric_item}>
                    <Typography variant="caption-regular" color={carterColors['text-600']}>
                      Creatives
                    </Typography>
                    <Typography variant="caption-semibold" color={carterColors['text-900']}>
                      {totalCreatives}
                    </Typography>
                  </div>
                </div>
                {campaignIsNew && <NewEntityChip variant="green" label="New" />}
              </div>
            </div>
          }
          backgroundColor={campaignAccordionHeaderBg}
          hoverColor={campaignAccordionHeaderBg}
          headerHeight="64px"
          contentPadding={0}
          defaultOpen={isFirstCampaign}
          onClick={isOpen => {
            if (isOpen) {
              setOpenCampaignAccordions(prev => new Set([...Array.from(prev), campaignKey]));
            } else {
              setOpenCampaignAccordions(prev => {
                const newSet = new Set(prev);
                newSet.delete(campaignKey);
                return newSet;
              });
            }
          }}
        >
          <div className={styles.dsp_details}>
            {campaignFields.map((field, fieldIndex) => (
              <FieldItem key={`campaign-dsp-${fieldIndex}`} label={field.label} value={field.value} />
            ))}
          </div>
          <div className={styles.ad_summary_head}>
            <Typography variant="body-semibold" color={carterColors['text-900']} verticalPadding="16px">
              AD ITEMS SUMMARY
            </Typography>
            <div className={styles.ad_items_container}>
              {adItemData?.map((adItem: HierarchicalMediaPlanAdItem, index: number) => {
                const dspBidBudgetFields = getBidBudgetFieldsFromDsp(adItem as HierarchicalMediaPlanAdItem);
                const dspTargetingFields = getTargetingFieldsFromDsp(adItem as HierarchicalMediaPlanAdItem);
                const adItemCreatives = getCreativesForAdItem(adItem as HierarchicalMediaPlanAdItem);
                const adItemStateKey = `${campaignKey}-ad-${index}`;
                const adItemIndexForCreatives = campaignIndex * 10000 + index;
                const adItemIsNew = isNewEntity(adItem?.effectiveStatus);
                const adItemAccordionHeaderBg = adItemIsNew ? carterColors['green-200'] : carterColors['white'];

                return (
                  <div
                    className={styles.ad_item_details}
                    key={adItemStateKey}
                    data-open={openAccordions.has(adItemStateKey)}
                    ref={el => {
                      accordionRefs.current[adItemStateKey] = el;
                    }}
                  >
                    <CarterAccordion
                      key={adItemStateKey}
                      title={
                        <div className={styles.ad_item_accordion_title}>
                          <span className={styles.level_chip}>Ad Item</span>
                          <div className={styles.ad_item_accordion_title_name}>
                            <LabelToolTip
                              label={adItem?.name || '—'}
                              trimLength={52}
                              labelClassName={styles.ad_item_name_text}
                            />
                          </div>
                          <div className={styles.ad_item_accordion_title_dates}>
                            <DateTime
                              date={adItem?.startDate || ''}
                              dateFormat={DATE_FORMAT.MMM_DD_YYYY}
                              hideTime
                              dateStyle={{
                                variant: 'caption-regular',
                                color: carterColors['text-800'],
                              }}
                            />
                            <Typography variant="caption-regular" color={carterColors['text-600']}>
                              →
                            </Typography>
                            <DateTime
                              date={adItem?.endDate || ''}
                              dateFormat={DATE_FORMAT.MMM_DD_YYYY}
                              hideTime
                              dateStyle={{
                                variant: 'caption-regular',
                                color: carterColors['text-900'],
                              }}
                            />
                          </div>
                          <div className={styles.ad_item_accordion_title_badges}>
                            {adItemCreatives.length > 0 && (
                              <Chip
                                label={`Creatives ${adItemCreatives.length}`}
                                variant="filled"
                                style={{
                                  fontSize: '12px',
                                  padding: '2px 8px',
                                  gap: '8px',
                                }}
                              />
                            )}
                            {isNewEntity(adItem?.effectiveStatus) && <NewEntityChip variant="green" label="New" />}
                          </div>
                        </div>
                      }
                      backgroundColor={adItemAccordionHeaderBg}
                      hoverColor={adItemAccordionHeaderBg}
                      headerHeight="64px"
                      contentPadding={0}
                      defaultOpen={index === 0}
                      onClick={isOpen => {
                        if (isOpen) {
                          setOpenAccordions(prev => new Set([...Array.from(prev), adItemStateKey]));
                        } else {
                          setOpenAccordions(prev => {
                            const newSet = new Set(prev);
                            newSet.delete(adItemStateKey);
                            return newSet;
                          });
                        }
                      }}
                    >
                      <div className={styles.ad_item_content_wrapper}>
                        <div className={styles.ad_item_bid_targeting_row}>
                          <div data-section="bid-budget" className={styles.ad_item_section}>
                            <div className={styles.ad_item_section_header}>
                              <Typography variant="body-semibold" color={carterColors['text-900']}>
                                Bid & Budget
                              </Typography>
                            </div>
                            <div className={styles.ad_item_section_body}>
                              <div className={styles.section_fields}>
                                {dspBidBudgetFields.map((field, fieldIndex) => (
                                  <FieldItem key={`dsp-bid-${fieldIndex}`} label={field.label} value={field.value} />
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className={styles.ad_item_section}>
                            <div className={styles.ad_item_section_header}>
                              <Typography variant="body-semibold" color={carterColors['text-900']}>
                                Targeting
                              </Typography>
                            </div>
                            <div className={styles.ad_item_section_body}>
                              <div className={styles.section_fields}>
                                {dspTargetingFields.map((field, fieldIndex) => (
                                  <FieldItem
                                    key={`dsp-targeting-${fieldIndex}`}
                                    label={field.label}
                                    value={field.value}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        {adItemCreatives.length > 0 && (
                          <div className={styles.ad_item_creatives_wrapper}>
                            <div className={styles.ad_item_section}>
                              <AdItemCreativesSection
                                adItemIndex={adItemIndexForCreatives}
                                adItem={adItem}
                                creatives={adItemCreatives.filter(Boolean) as HierarchicalMediaPlanCreative[]}
                                expandedCreativeKey={expandedCreativeKey}
                                onExpandedCreativeKeyChange={setExpandedCreativeKey}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </CarterAccordion>
                  </div>
                );
              })}
            </div>
          </div>
        </CarterAccordion>
      </div>
    );
  };

  if (!campaignsForDsp.length) {
    return (
      <div className={styles.details_container}>
        <div className={styles.dsp_details}>
          <Typography variant="body-regular" color={carterColors['text-600']}>
            No campaigns found for this channel.
          </Typography>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.details_container}>
      {campaignsForDsp.map((campaign, index) => renderCampaignAccordion(campaign, index))}
    </div>
  );
};

export default MediaPlanDetails;
