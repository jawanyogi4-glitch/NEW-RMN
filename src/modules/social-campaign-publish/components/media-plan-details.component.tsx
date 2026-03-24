import { CarterAccordion, carterColors, Typography } from 'shyftlabs-dsl';
import {
  ChannelCode,
  HierarchicalMediaPlanSaveResult,
  HierarchicalMediaPlanAdItem,
  HierarchicalMediaPlanCreative,
} from 'types';
import { useState, useRef, useEffect } from 'react';
import { numericHelper } from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { budgetDivideByHundred } from '@/common/social.helper';
import NewEntityChip from '@/components/new-entity-chip';
import styles from '../styles/publish-media-plan.module.scss';
import ExpandableList from './expandable-list.component';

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

const formatDisplayValue = (value: any): string => {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value !== 'string') return String(value);

  return value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, char => char.toUpperCase());
};

const isUrl = (value: string): boolean => {
  if (!value || typeof value !== 'string') return false;

  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

const isNewEntity = (effectiveStatus: string | null | undefined): boolean => {
  return effectiveStatus === 'ADDED';
};

const formatUrlValue = (value: string): React.ReactNode => {
  if (!value || typeof value !== 'string') return value;

  try {
    const url = new URL(value);
    return (
      <a
        href={url.href}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          color: carterColors['brand-600'],
          wordBreak: 'break-all',
        }}
      >
        {url.href}
      </a>
    );
  } catch {
    return value;
  }
};

const FieldItem = ({ label, value, variant }: { label: string; value?: React.ReactNode; variant?: 'horizontal' }) => {
  return (
    <div className={variant === 'horizontal' ? styles.field_item_horizontal : styles.field_item}>
      <Typography variant="caption-medium" color={carterColors['text-600']}>
        {label}
      </Typography>
      <Typography variant="caption-semibold" color={carterColors['text-900']}>
        {value}
      </Typography>
    </div>
  );
};

const MediaPlanDetails = ({ mediaPlan, type }: IMediaPlanDetails) => {
  const [openAccordions, setOpenAccordions] = useState<Set<number>>(new Set());
  const [expandedCreatives, setExpandedCreatives] = useState<Set<string>>(new Set());
  const accordionRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});
  const prevOpenAccordions = useRef<Set<number>>(new Set());
  const isInitialLoad = useRef<boolean>(true);

  const campaignData = mediaPlan?.campaigns?.find(campaign => campaign?.dspCode === type);
  const adItemData = campaignData?.adItems || [];

  useState(() => {
    if ((adItemData ?? []).length > 0) {
      setOpenAccordions(new Set([0]));
    }
  });

  useEffect(() => {
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      prevOpenAccordions.current = new Set(openAccordions);
      return;
    }

    const newlyOpened = Array.from(openAccordions).filter(index => !prevOpenAccordions.current.has(index));

    newlyOpened.forEach(index => {
      const accordionElement = accordionRefs.current[index];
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

  const getCampaignFieldsFromDsp = () => {
    const dspTranslations = (campaignData?.dspTranslations || []) as DspTranslation[];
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
                value: <ExpandableList items={value} formatItem={formatDisplayValue} maxInitialItems={3} />,
              });
            }
          }
        } else if (typeof value === 'object' && value !== null) {
          // Handle object values by expanding them into individual fields
          Object.keys(value).forEach(subKey => {
            const subValue = value[subKey];
            const subLabel = camelCaseToReadable(subKey);
            const displayValue =
              subValue === null || subValue === undefined || subValue === '' ? '-' : formatDisplayValue(subValue);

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
            formattedValue = formatDisplayValue(value);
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
              displayValue = subLabel === 'Currency' ? displayValue : formatDisplayValue(displayValue);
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
            formattedValue = formatDisplayValue(value);
          } else {
            formattedValue = formatDisplayValue(value);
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

  const getAdItemGeneralFieldsFromDsp = (adItem: HierarchicalMediaPlanAdItem) => {
    const dspTranslations = (adItem?.dspTranslations || []) as DspTranslation[];
    const fields: any[] = [];

    const generalTranslations = dspTranslations.filter(translation => translation.type === 'OTHER');

    generalTranslations.forEach(translation => {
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
            // Check if it's a geolocation array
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
                value: <ExpandableList items={value} formatItem={formatDisplayValue} maxInitialItems={1} />,
              });
            }
          }
        } else if (typeof value === 'object' && value !== null) {
          // Handle object values by expanding them into individual fields
          Object.keys(value).forEach(subKey => {
            const subValue = value[subKey];
            const subLabel = camelCaseToReadable(subKey);
            const displayValue =
              subValue === null || subValue === undefined || subValue === '' ? '-' : formatDisplayValue(subValue);

            fields.push({
              label: `${subLabel}:`,
              value: displayValue,
            });
          });
        } else {
          let formattedValue: React.ReactNode = value;

          // Use valueType to determine formatting
          if (valueType === 'DATE') {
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
          } else if (valueType === 'CURRENCY') {
            formattedValue = numericHelper(budgetDivideByHundred(value), {
              append: '$',
              appendPosition: 'start',
              trimTo: 2,
            });
          } else {
            formattedValue = formatDisplayValue(value);
          }

          fields.push({
            label: `${label}:`,
            value: ['Deal Type'].includes(label) ? value : formattedValue,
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
        const formatter = isGeolocationArray ? formatGeolocation : formatDisplayValue;
        formattedValue = <ExpandableList items={value} formatItem={formatter} maxInitialItems={3} />;
      } else if (typeof value === 'object') {
        Object.entries(value).forEach(([subKey, subValue]) => {
          const subLabel = camelCaseToReadable(subKey);
          const displayValue =
            subValue === null || subValue === undefined || subValue === '' ? '-' : formatDisplayValue(subValue);

          fields.push({
            label: `${subLabel}:`,
            value: displayValue,
          });
        });
        return;
      } else {
        formattedValue = formatDisplayValue(value);
      }

      fields.push({
        label: `${label}:`,
        value: formattedValue,
      });
    });

    return fields;
  };

  const getCreativesForAdItem = (adItem: HierarchicalMediaPlanAdItem) => adItem?.creatives || [];

  const getCreativeFields = (creative: HierarchicalMediaPlanCreative) => {
    if (!creative?.dspTranslations) return [];

    const dspTranslations = (creative.dspTranslations || []) as DspTranslation[];
    const fields: any[] = [];

    dspTranslations.forEach(translation => {
      const { key, value, valueType } = translation;
      if (value !== undefined && value !== null && value !== '') {
        // Skip the 'items' key
        if (key === 'items') {
          return;
        }

        // Handle object values by expanding them into individual fields
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          // Expand object properties into individual fields
          Object.keys(value).forEach(subKey => {
            const subValue = value[subKey];
            const subLabel = camelCaseToReadable(subKey);

            let displayValue: any = subValue === null || subValue === undefined || subValue === '' ? '-' : subValue;

            if (typeof subValue === 'string' && isUrl(subValue)) {
              displayValue = formatUrlValue(subValue);
            } else if (Array.isArray(subValue)) {
              // Handle arrays within objects (e.g., placement assets)
              if (subValue.length === 0) {
                displayValue = '-';
              } else {
                const isPlacementArray = subValue.some(
                  item => item && typeof item === 'object' && (item.placementName || item.name),
                );

                if (isPlacementArray) {
                  const formatPlacement = (placement: any): string => {
                    if (!placement || typeof placement !== 'object') return '';
                    const name = placement.placementName || placement.name || 'Unknown';
                    const platform = placement.platforms ? ` (${placement.platforms})` : '';
                    return `${name}${platform}`;
                  };
                  displayValue = <ExpandableList items={subValue} formatItem={formatPlacement} maxInitialItems={3} />;
                } else {
                  displayValue = (
                    <ExpandableList items={subValue} formatItem={formatDisplayValue} maxInitialItems={1} />
                  );
                }
              }
            } else if (displayValue !== '-') {
              displayValue = formatDisplayValue(displayValue);
            }

            fields.push({
              label: `${subLabel}:`,
              value: displayValue,
            });
          });
        } else {
          const label = camelCaseToReadable(key);
          let formattedValue = value;

          // Check if value is an array FIRST, regardless of valueType
          if (Array.isArray(value)) {
            if (value.length === 0) {
              formattedValue = '-';
            } else {
              // Check if array contains placement-like objects by structure
              const isPlacementArray = value.some(
                item => item && typeof item === 'object' && (item.placementName || item.name),
              );

              if (isPlacementArray) {
                const formatPlacement = (placement: any): string => {
                  if (!placement || typeof placement !== 'object') return '';
                  const name = placement.placementName || placement.name || 'Unknown';
                  const platform = placement.platforms ? ` (${placement.platforms})` : '';
                  return `${name}${platform}`;
                };
                formattedValue = <ExpandableList items={value} formatItem={formatPlacement} maxInitialItems={3} />;
              } else {
                formattedValue = <ExpandableList items={value} formatItem={formatDisplayValue} maxInitialItems={1} />;
              }
            }
          } else if (valueType === 'BOOLEAN' || typeof value === 'boolean') {
            formattedValue = value ? 'Yes' : 'No';
          } else if (valueType === 'URL' || (typeof value === 'string' && isUrl(value))) {
            formattedValue = formatUrlValue(value);
          } else {
            formattedValue = formatDisplayValue(value);
          }

          fields.push({
            label: `${label}:`,
            value: formattedValue,
          });
        }
      }
    });

    return fields;
  };

  return (
    <>
      <div className={styles.details_container}>
        <div className={styles.summary_head}>
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            Campaign Summary
          </Typography>
        </div>
        <div className={styles.dsp_details}>
          {getCampaignFieldsFromDsp().map((field, fieldIndex) => (
            <FieldItem key={`campaign-dsp-${fieldIndex}`} label={field.label} value={field.value} />
          ))}
        </div>
        <div className={styles.ad_summary_head}>
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            Ad Items Summary
          </Typography>
        </div>

        <div className={styles.ad_items_container}>
          {adItemData?.map((adItem, index) => {
            const dspGeneralFields = getAdItemGeneralFieldsFromDsp(adItem as HierarchicalMediaPlanAdItem);
            const dspBidBudgetFields = getBidBudgetFieldsFromDsp(adItem as HierarchicalMediaPlanAdItem);
            const dspTargetingFields = getTargetingFieldsFromDsp(adItem as HierarchicalMediaPlanAdItem);
            const adItemCreatives = getCreativesForAdItem(adItem as HierarchicalMediaPlanAdItem);

            // Only the first accordion (index 0) should be open by default
            const isDefaultOpen = index === 0;

            return (
              <div
                className={styles.ad_item_details}
                key={index}
                data-open={openAccordions.has(index)}
                ref={el => {
                  accordionRefs.current[index] = el;
                }}
              >
                <CarterAccordion
                  key={index}
                  title={
                    <div className={styles.accordion_title_with_chips}>
                      <Typography trimLength={90}>{adItem?.name}</Typography>
                      <div className={styles.chips_container}>
                        {isNewEntity(adItem?.effectiveStatus) && <NewEntityChip variant="green" label="New Ad Item" />}
                        {/* Check if this ad item has new creatives */}
                        {adItem?.creatives?.some(creative => isNewEntity(creative?.effectiveStatus)) && (
                          <NewEntityChip variant="green" label="New Creative" />
                        )}
                      </div>
                    </div>
                  }
                  backgroundColor={carterColors['grey-200']}
                  hoverColor={carterColors['grey-300']}
                  defaultOpen={isDefaultOpen}
                  onClick={isOpen => {
                    if (isOpen) {
                      setOpenAccordions(prev => new Set([...Array.from(prev), index]));
                    } else {
                      setOpenAccordions(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(index);
                        return newSet;
                      });
                    }
                  }}
                >
                  <div className={styles.general_details}>
                    {dspGeneralFields.map((field, fieldIndex) => (
                      <FieldItem key={`dsp-general-${fieldIndex}`} label={field.label} value={field.value} />
                    ))}
                  </div>

                  <div className={styles.details_wrapper}>
                    <div className={styles.other_details}>
                      <div className={styles.detail_card}>
                        <Typography variant="body-semibold" color={carterColors['text-900']}>
                          Bid & Budget
                        </Typography>
                        <div className={styles.lines}>
                          {dspBidBudgetFields.map((field, fieldIndex) => (
                            <FieldItem
                              variant="horizontal"
                              key={`dsp-bid-${fieldIndex}`}
                              label={field.label}
                              value={field.value}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className={styles.other_details}>
                      <div className={styles.detail_card}>
                        <Typography variant="body-semibold" color={carterColors['text-900']}>
                          Targeting
                        </Typography>
                        <div className={styles.lines}>
                          {dspTargetingFields.map((field, fieldIndex) => (
                            <FieldItem
                              variant="horizontal"
                              key={`dsp-targeting-${fieldIndex}`}
                              label={field.label}
                              value={field.value}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {adItemCreatives.length > 0 && (
                      <div className={styles.other_details}>
                        <div className={styles.detail_card}>
                          <div className={styles.creative_header}>
                            <Typography variant="body-semibold" color={carterColors['text-900']}>
                              Creatives ({adItemCreatives.length})
                            </Typography>
                            {adItemCreatives.some(creative => isNewEntity(creative?.effectiveStatus)) && (
                              <NewEntityChip label="New" variant="green" />
                            )}
                          </div>

                          <div className={styles.creatives_grid_container}>
                            {adItemCreatives.map((creative, creativeIndex) => {
                              const creativeDspFields = getCreativeFields(creative as HierarchicalMediaPlanCreative);
                              const allCreativeFields = creativeDspFields;
                              const creativeKey = `grid-${creative?.id || creativeIndex}`;
                              const isExpanded = expandedCreatives?.has(creativeKey);

                              return (
                                <div
                                  key={`creative-${creative?.id || creativeIndex}`}
                                  className={styles.creative_grid_item}
                                >
                                  <div className={styles.creative_grid_header}>
                                    <Typography variant="caption-semibold" color={carterColors['text-800']}>
                                      {`Creative ${creativeIndex + 1}`}
                                    </Typography>
                                    {isNewEntity(creative?.effectiveStatus) && (
                                      <div className={styles.mini_chip}>New</div>
                                    )}
                                  </div>
                                  <div className={styles.creative_grid_fields}>
                                    {allCreativeFields
                                      .slice(0, isExpanded ? allCreativeFields.length : 3)
                                      .map((field, fieldIndex) => (
                                        <FieldItem
                                          variant="horizontal"
                                          key={`grid-creative-${creativeIndex}-field-${fieldIndex}`}
                                          label={field.label}
                                          value={field.value}
                                        />
                                      ))}
                                    {allCreativeFields.length > 3 && (
                                      <button
                                        className={styles.more_fields_button}
                                        onClick={e => {
                                          e.stopPropagation();
                                          setExpandedCreatives(prev => {
                                            const newSet = new Set(prev);
                                            if (isExpanded) {
                                              newSet.delete(creativeKey);
                                            } else {
                                              newSet.add(creativeKey);
                                            }
                                            return newSet;
                                          });
                                        }}
                                      >
                                        <Typography variant="caption-medium" color={carterColors['brand-600']}>
                                          {isExpanded ? 'Show Less' : `+${allCreativeFields.length - 3} more fields`}
                                        </Typography>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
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
    </>
  );
};

export default MediaPlanDetails;
