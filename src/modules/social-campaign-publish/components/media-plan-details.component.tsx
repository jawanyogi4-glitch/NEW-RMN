import { Accordion, carterColors, Typography, Chip } from 'carter-dsl';
import {
  ChannelCode,
  HierarchicalMediaPlanSaveResult,
  HierarchicalMediaPlanAdItem,
  HierarchicalMediaPlanCreative,
  MediaPlanFieldChange,
} from 'types';
import { useState, useRef, useEffect } from 'react';
import {
  formatMediaPlanDisplayString,
  formatMediaPlanDisplayValue,
  numericHelper,
  truncateString,
} from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { budgetDivideByHundred } from '@/common/social.helper';
import NewEntityChip from '@/components/new-entity-chip';
import { LabelToolTip } from '@/components/tooltip';
import { formatLocationHierarchy } from '@/components/geolocation-map/utils';
import useAccount from '@/contexts/account/account-data.hook';
import styles from '../styles/publish-media-plan.module.scss';
import { formatFieldChangeValue, getEntityFieldChange } from '../helpers/media-plan-field-change.helper';
import {
  dedupeFieldsByKey,
  filterBidBudgetFieldsForScalarOverlap,
  filterCampaignFieldsForScalarOverlap,
} from '../helpers/media-plan-fields.helper';
import FieldChangeValue from './field-change-value.component';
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

const FieldItem = ({
  label,
  value,
  versionFieldChanges,
  fieldKey,
  dspFieldKey,
}: {
  label: string;
  value?: React.ReactNode;
  versionFieldChanges?: MediaPlanFieldChange[] | null;
  fieldKey?: string;
  dspFieldKey?: string;
}) => {
  const change = fieldKey ? getEntityFieldChange(versionFieldChanges, fieldKey, dspFieldKey) : undefined;
  const displayValue = change ? <FieldChangeValue change={change} /> : value;

  return (
    <div className={styles.field_item}>
      <Typography variant="label-default" color={carterColors['text-tertiary']}>
        {label}
      </Typography>
      <div className={styles.field_value_cell}>
        {typeof displayValue === 'string' ? (
          <LabelToolTip label={displayValue} trimLength={40} labelClassName={styles.field_value_text} />
        ) : (
          <div className={styles.field_value_rich}>{displayValue}</div>
        )}
      </div>
    </div>
  );
};

const renderScalarCampaignFields = (
  campaign: {
    startDate?: string | null;
    endDate?: string | null;
    totalBudget?: number | null;
    versionFieldChanges?: MediaPlanFieldChange[] | null;
  },
  timeZone: string,
) => {
  const fields: Array<{ label: string; fieldKey: string; value: React.ReactNode }> = [];

  if (campaign.startDate) {
    fields.push({
      label: 'Start Date:',
      fieldKey: 'startDate',
      value: formatFieldChangeValue(campaign.startDate, 'startDate', timeZone),
    });
  }
  if (campaign.endDate) {
    fields.push({
      label: 'End Date:',
      fieldKey: 'endDate',
      value: formatFieldChangeValue(campaign.endDate, 'endDate', timeZone),
    });
  }
  if (campaign.totalBudget != null) {
    fields.push({
      label: 'Total Budget:',
      fieldKey: 'totalBudget',
      value: formatFieldChangeValue(campaign.totalBudget, 'totalBudget'),
    });
  }

  return fields;
};

const renderScalarAdItemFields = (
  adItem: {
    startDate?: string | null;
    endDate?: string | null;
    lifetimeBudget?: number | null;
  },
  timeZone: string,
) => {
  const fields: Array<{ label: string; fieldKey: string; value: React.ReactNode }> = [];

  if (adItem.startDate) {
    fields.push({
      label: 'Start Date:',
      fieldKey: 'startDate',
      value: formatFieldChangeValue(adItem.startDate, 'startDate', timeZone),
    });
  }
  if (adItem.endDate) {
    fields.push({
      label: 'End Date:',
      fieldKey: 'endDate',
      value: formatFieldChangeValue(adItem.endDate, 'endDate', timeZone),
    });
  }
  if (adItem.lifetimeBudget != null) {
    fields.push({
      label: 'Lifetime Budget:',
      fieldKey: 'lifetimeBudget',
      value: formatFieldChangeValue(adItem.lifetimeBudget, 'lifetimeBudget'),
    });
  }

  return fields;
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
  const { timeZone } = useAccount();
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
              fieldKey: key,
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
                return formatLocationHierarchy({
                  city: geo.city,
                  state: geo.region ?? geo.state,
                  country: geo.countryCode ?? geo.country,
                });
              };
              fields.push({
                label: `${label}:`,
                value: <ExpandableList items={value} formatItem={formatGeo} maxInitialItems={3} />,
                fieldKey: key,
              });
            } else {
              fields.push({
                label: `${label}:`,
                value: <ExpandableList items={value} formatItem={formatMediaPlanDisplayValue} maxInitialItems={3} />,
                fieldKey: key,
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
              fieldKey: subKey,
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
                dateStyle={{
                  variant: 'label-default',
                  color: carterColors['text-primary'],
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
            fieldKey: key,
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
              fieldKey: subKey,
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
            fieldKey: key,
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
        ['city', 'state', 'country'],
        ['city', 'region', 'countryCode'],
      ];

      for (const [cityKey, stateKey, countryKey] of locationFieldSets) {
        const city = geo[cityKey];
        const state = geo[stateKey];
        const country = geo[countryKey] ?? geo.countryCode ?? geo.country;
        if (city || state || country) {
          let result = formatLocationHierarchy({ city, state, country });
          if (geo.rangeInKms) {
            result += ` (within ${geo.rangeInKms} km)`;
          }
          return result;
        }
      }

      const fallback = formatLocationHierarchy({
        city: geo.city,
        state: geo.state ?? geo.region,
        country: geo.country ?? geo.countryCode,
      });
      if (fallback) {
        return geo.rangeInKms ? `${fallback} (within ${geo.rangeInKms} km)` : fallback;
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
        'region',
        'countryCode',
        'adItem_country',
        'adItem_geolocation_country',
        'adItem_geolocation_state',
        'adItem_geolocation_city',
      ];

      return geoKeys.some(key => key in item) || item.type === 'geo' || typeof item.value === 'string';
    };

    targetingTranslations.forEach(translation => {
      const { key, value, valueType } = translation;
      if (value === undefined || value === null || value === '' || key === 'targetingMetadata') {
        return;
      }
      // For Amazon DSP, fix targetingDevices array of objects
      if (type === ChannelCode.AmazonDsp && key === 'targetingDevices' && Array.isArray(value)) {
        const subKeys = Array.from(
          new Set(value.flatMap((item: any) => (item && typeof item === 'object' ? Object.keys(item) : []))),
        );

        subKeys.forEach(subKey => {
          const subValues = Array.from(
            new Set(
              value.map((item: any) => item?.[subKey]).filter((v: any) => v !== undefined && v !== null && v !== ''),
            ),
          );

          if (subValues.length > 0) {
            fields.push({
              label: `${camelCaseToReadable(subKey)}:`,
              value: subValues.map(formatMediaPlanDisplayValue).join(', '),
              fieldKey: key,
            });
          }
        });
        return;
      }

      const label = camelCaseToReadable(key);
      let formattedValue: React.ReactNode = value;

      if (valueType === 'LABELED_URL_ARRAY') {
        formattedValue = value;
      } else if (key === 'searchKeywords') {
        const formatSearchKeyword = (item: any): string => {
          if (!item || typeof item !== 'object') return String(item);
          return item.matchType ? `${item.keyword} (${formatMediaPlanDisplayString(item.matchType)})` : item.keyword;
        };
        formattedValue = Array.isArray(value) ? (
          <ExpandableList items={value} formatItem={formatSearchKeyword} maxInitialItems={3} />
        ) : (
          formatMediaPlanDisplayValue(value)
        );
      } else if (Array.isArray(value)) {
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
            fieldKey: subKey,
          });
        });
        return;
      } else {
        formattedValue = formatMediaPlanDisplayValue(value);
      }

      fields.push({
        label: `${label}:`,
        value: formattedValue,
        fieldKey: key,
      });
    });

    return fields;
  };

  const getCreativesForAdItem = (adItem: HierarchicalMediaPlanAdItem) => adItem?.creatives || [];

  // Render a single campaign accordion
  const renderCampaignAccordion = (campaign: any, campaignIndex: number) => {
    const adItemData = campaign?.adItems || [];
    const totalCreatives = adItemData.reduce((sum: number, adItem: any) => sum + (adItem?.creatives?.length || 0), 0);
    const campaignScalarFields = renderScalarCampaignFields(campaign, timeZone);
    const campaignFields = dedupeFieldsByKey(
      filterCampaignFieldsForScalarOverlap(getCampaignFieldsFromDsp(campaign), campaignScalarFields),
    );
    const campaignObjective = getCampaignObjectiveValue(campaign, type, campaignFields);
    const campaignKey = `campaign-${campaign?.id || campaignIndex}`;
    const isCampaignOpen = openCampaignAccordions.has(campaignKey);
    const isFirstCampaign = campaignIndex === 0;
    const campaignIsNew = isNewEntity((campaign as { effectiveStatus?: string | null }).effectiveStatus);

    return (
      <div
        key={campaignKey}
        className={styles.campaign_accordion_wrapper}
        data-open={isCampaignOpen}
        data-header-bg={campaignIsNew ? 'new' : 'existing'}
      >
        <Accordion
          className={styles.media_plan_accordion}
          label={
            <div className={styles.campaign_accordion_title}>
              {/* Left side */}
              <div className={styles.campaign_title_left}>
                <LabelToolTip
                  label={campaign?.name || 'Campaign'}
                  trimLength={60}
                  labelClassName={styles.campaign_name_header}
                />
                {campaign?.campaignId && (
                  <span className={styles.campaign_id_shrink}>
                    <Typography variant="body-default" color={carterColors['text-tertiary']}>
                      {campaign?.campaignId}
                    </Typography>
                  </span>
                )}
              </div>

              {/* Right side metrics + New */}
              <div className={styles.campaign_title_right}>
                <div className={styles.campaign_title_metrics}>
                  <div className={styles.campaign_metric_item}>
                    <Typography variant="label-small" color={carterColors['text-tertiary']}>
                      Objective
                    </Typography>
                    <Typography variant="label-default" color={carterColors['text-primary']}>
                      {campaignObjective}
                    </Typography>
                  </div>
                  <div className={styles.campaign_metric_item}>
                    <Typography variant="label-small" color={carterColors['text-tertiary']}>
                      Ad Items
                    </Typography>
                    <Typography variant="label-default" color={carterColors['text-primary']}>
                      {adItemData.length}
                    </Typography>
                  </div>
                  <div className={styles.campaign_metric_item}>
                    <Typography variant="label-small" color={carterColors['text-tertiary']}>
                      Creatives
                    </Typography>
                    <Typography variant="label-default" color={carterColors['text-primary']}>
                      {totalCreatives}
                    </Typography>
                  </div>
                </div>
                {campaignIsNew && <NewEntityChip variant="green" label="New" />}
              </div>
            </div>
          }
          variant="filled"
          defaultOpen={isFirstCampaign}
          onOpenChange={open => {
            if (open) {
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
            {campaignScalarFields.map(field => (
              <FieldItem
                key={`campaign-scalar-${field.fieldKey}`}
                label={field.label}
                value={field.value}
                versionFieldChanges={campaign.versionFieldChanges}
                fieldKey={field.fieldKey}
              />
            ))}
            {campaignFields.map((field, fieldIndex) => (
              <FieldItem
                key={`campaign-dsp-${fieldIndex}`}
                label={field.label}
                value={field.value}
                versionFieldChanges={campaign.versionFieldChanges}
                fieldKey={field.fieldKey}
                dspFieldKey={field.fieldKey}
              />
            ))}
          </div>
          <div className={styles.ad_summary_head}>
            <Typography
              variant="body-strong"
              color={carterColors['text-primary']}
              className={styles.ad_items_summary_title}
            >
              AD ITEMS SUMMARY
            </Typography>
            <div className={styles.ad_items_container}>
              {adItemData?.map((adItem: HierarchicalMediaPlanAdItem, index: number) => {
                const adItemScalarFields = renderScalarAdItemFields(adItem as HierarchicalMediaPlanAdItem, timeZone);
                const dspBidBudgetFields = filterBidBudgetFieldsForScalarOverlap(
                  getBidBudgetFieldsFromDsp(adItem as HierarchicalMediaPlanAdItem),
                  adItemScalarFields,
                );
                const dspTargetingFields = getTargetingFieldsFromDsp(adItem as HierarchicalMediaPlanAdItem);
                const adItemCreatives = getCreativesForAdItem(adItem as HierarchicalMediaPlanAdItem);
                const adItemStateKey = `${campaignKey}-ad-${index}`;
                const adItemIndexForCreatives = campaignIndex * 10000 + index;
                const adItemIsNew = isNewEntity(adItem?.effectiveStatus);

                return (
                  <div
                    className={styles.ad_item_details}
                    key={adItemStateKey}
                    data-open={openAccordions.has(adItemStateKey)}
                    data-header-bg={adItemIsNew ? 'new' : 'default'}
                    ref={el => {
                      accordionRefs.current[adItemStateKey] = el;
                    }}
                  >
                    <Accordion
                      key={adItemStateKey}
                      className={styles.media_plan_accordion}
                      label={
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
                              dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
                              dateStyle={{
                                variant: 'label-small',
                                color: carterColors['neutral-800'],
                              }}
                            />
                            <Typography variant="label-small" color={carterColors['text-tertiary']}>
                              →
                            </Typography>
                            <DateTime
                              date={adItem?.endDate || ''}
                              dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
                              dateStyle={{
                                variant: 'label-small',
                                color: carterColors['text-primary'],
                              }}
                            />
                          </div>
                          <div className={styles.ad_item_accordion_title_badges}>
                            {adItemCreatives.length > 0 && (
                              <Chip label={`Creatives ${adItemCreatives.length}`} emphasis="solid" size="small" />
                            )}
                            {isNewEntity(adItem?.effectiveStatus) && <NewEntityChip variant="green" label="New" />}
                          </div>
                        </div>
                      }
                      variant="filled"
                      defaultOpen={index === 0}
                      onOpenChange={open => {
                        if (open) {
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
                        {adItemScalarFields.length > 0 && (
                          <div className={styles.ad_item_scalar_fields}>
                            {adItemScalarFields.map(field => (
                              <FieldItem
                                key={`ad-item-scalar-${field.fieldKey}`}
                                label={field.label}
                                value={field.value}
                                versionFieldChanges={adItem?.versionFieldChanges}
                                fieldKey={field.fieldKey}
                              />
                            ))}
                          </div>
                        )}
                        <div className={styles.ad_item_bid_targeting_row}>
                          <div data-section="bid-budget" className={styles.ad_item_section}>
                            <div className={styles.ad_item_section_header}>
                              <Typography variant="body-strong" color={carterColors['text-primary']}>
                                Bid & Budget
                              </Typography>
                            </div>
                            <div className={styles.ad_item_section_body}>
                              <div className={styles.section_fields}>
                                {dspBidBudgetFields.map((field, fieldIndex) => (
                                  <FieldItem
                                    key={`dsp-bid-${fieldIndex}`}
                                    label={field.label}
                                    value={field.value}
                                    versionFieldChanges={adItem?.versionFieldChanges}
                                    fieldKey={field.fieldKey}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className={styles.ad_item_section}>
                            <div className={styles.ad_item_section_header}>
                              <Typography variant="body-strong" color={carterColors['text-primary']}>
                                Targeting
                              </Typography>
                            </div>
                            <div className={styles.ad_item_section_body}>
                              <div className={styles.section_fields}>
                                {dspTargetingFields.map((field, fieldIndex) => (
                                  <FieldItem
                                    key={`dsp-targeting-${fieldIndex}`}
                                    label={field.label}
                                    value={
                                      field.valueType === 'LABELED_URL_ARRAY' ? (
                                        <div className={styles.labeled_url_list}>
                                          {(Array.isArray(field.value) ? field.value : [])
                                            .filter((item: any) => item && item.url)
                                            .map((item: any, itemIndex: number) => (
                                              <a
                                                key={`dsp-targeting-${fieldIndex}-${itemIndex}`}
                                                href={item.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                              >
                                                <Chip
                                                  label={truncateString(item.label || item.url, 30)}
                                                  size="small"
                                                  title={item.label || item.url}
                                                />
                                              </a>
                                            ))}
                                        </div>
                                      ) : (
                                        field.value
                                      )
                                    }
                                    versionFieldChanges={adItem?.versionFieldChanges}
                                    fieldKey={field.fieldKey}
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
                    </Accordion>
                  </div>
                );
              })}
            </div>
          </div>
        </Accordion>
      </div>
    );
  };

  if (!campaignsForDsp.length) {
    return (
      <div className={styles.details_container}>
        <div className={styles.dsp_details}>
          <Typography variant="body-default" color={carterColors['text-tertiary']}>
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
