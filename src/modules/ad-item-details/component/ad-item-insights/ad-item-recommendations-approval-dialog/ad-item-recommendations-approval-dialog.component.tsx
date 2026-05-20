import { Button, carterColors, Chips, Typography } from 'shyftlabs-dsl';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ChevronsUpIcon } from 'lucide-react';
import { CloseIcon, ArrowRight } from '@/lib/icons';
import InsightsIcon from '@/assets/images/insights.svg';
import CheckBox from '@/components/checkbox/checkbox.component';
import {
  RecommendationKey,
  RecommendationImpact,
  getRecommendationImpactDisplay,
} from '@/modules/ad-item-details/helper/ad-item-recommendations.helper';
import { AUTO_APPROVAL_HELPER_NOTE } from '@/common/constants';
import styles from './ad-item-recommendations-approval-dialog.module.scss';

type RecommendationMappingType = Array<{ id: number | string; name: string }> | Array<string>;

type InsightsApprovalDialogType = {
  isBidType?: boolean;
  showMaxBidWarning?: boolean;
  isActionable?: Partial<Record<'saveAsDraft' | 'saveAndSubmit', boolean>>;
  autoUpdate?: Record<'keywords' | 'pageCategories', boolean>;
  recommendations?: Array<{
    title: string;
    key: RecommendationKey;
    current?: string | number;
    recommended?: string | Array<string>;
    meta?: any;
    disabled?: boolean;
    recommendationMapping?: RecommendationMappingType;
    impact?: RecommendationImpact | null;
  }>;
  initialSelection?: RecommendationKey;
  handleClose: () => void;
  handleApply: (options: {
    selected?: Array<{
      title: string;
      key: RecommendationKey;
      current?: string | number;
      recommended?: string | Array<string>;
      meta?: any;
      recommendationMapping?: RecommendationMappingType;
    }>;
    type: 'draft' | 'approve';
  }) => void;
};

export const AdItemRecommendationsApprovalDialog: React.FC<InsightsApprovalDialogType> = props => {
  const {
    isBidType,
    initialSelection,
    showMaxBidWarning = false,
    autoUpdate = { keywords: false, pageCategories: false },
    recommendations = [],
    isActionable = { saveAndSubmit: true, saveAsDraft: true },
    handleClose,
    handleApply,
  } = props;
  const [selectedKeys, setSelectedKeys] = useState<Array<RecommendationKey>>([]);
  const [localRecommendations, setLocalRecommendations] = useState(recommendations);
  const { keywords: isAutoUpdateKeywords, pageCategories: isAutoUpdatePageCategories } = autoUpdate;
  const eligibleRecommendations = localRecommendations.filter(item => !item.disabled);

  const isNotActionable = !isActionable.saveAsDraft && !isActionable.saveAndSubmit;

  useEffect(() => {
    if (initialSelection) {
      setSelectedKeys([initialSelection]);
    }
  }, [initialSelection]);

  useEffect(() => {
    setLocalRecommendations(recommendations);
  }, [recommendations]);

  const handleSelectionChange = (key: RecommendationKey) => {
    setSelectedKeys(prev => (prev.includes(key) ? prev.filter(item => item !== key) : prev.concat(key)));
  };

  const handleSelectAll = (checked?: boolean) => {
    setSelectedKeys(checked ? eligibleRecommendations.map(item => item.key) : []);
  };

  const handlePositiveClick = (type: 'draft' | 'approve') => {
    handleApply({
      type,
      selected: localRecommendations.filter(item => selectedKeys.includes(item.key)),
    });
  };

  const handleChipRemove = (itemKey: RecommendationKey, chipToRemove: string) => {
    setLocalRecommendations(prev =>
      prev.map(item => {
        if (item.key === itemKey && Array.isArray(item.recommended) && Array.isArray(item.recommendationMapping)) {
          // Prevent removal if only one chip remains
          if (item.recommended.length <= 1) {
            return item;
          }

          // For keywords, recommendationMapping is array of strings
          if (
            itemKey === 'keywords' &&
            (item.recommendationMapping as string[]).every((x: string) => typeof x === 'string')
          ) {
            return {
              ...item,
              recommended: item.recommended.filter(chip => chip !== chipToRemove),
              meta: Array.isArray(item.meta) ? item.meta.filter((chip: string) => chip !== chipToRemove) : item.meta,
              recommendationMapping: (item.recommendationMapping as string[]).filter(chip => chip !== chipToRemove),
            };
          } else if (
            (item.recommendationMapping as { id: number | string; name: string }[]).every(
              (x: { id: number | string; name: string }) =>
                typeof x === 'object' && x !== null && 'id' in x && 'name' in x,
            )
          ) {
            // For others, recommendationMapping is array of objects with id and name
            const mappingToRemove = (item.recommendationMapping as { id: number | string; name: string }[]).find(
              obj => obj.name === chipToRemove,
            );
            const idToRemove = mappingToRemove?.id;
            return {
              ...item,
              recommended: item.recommended.filter(chip => chip !== chipToRemove),
              meta: Array.isArray(item.meta) ? item.meta.filter((id: any) => id !== idToRemove) : item.meta,
              recommendationMapping: (item.recommendationMapping as { id: number | string; name: string }[]).filter(
                obj => obj.name !== chipToRemove,
              ),
            };
          }
        }
        return item;
      }),
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div>
          <Typography variant="subtitle-semibold" color={carterColors['text-800']}>
            Recommended Changes
          </Typography>
          <Typography variant="body-regular" color={carterColors['text-600']} verticalPadding="4px">
            Optimize Performance
          </Typography>
        </div>
        <div className={styles.action_container}>
          {isActionable.saveAsDraft && (
            <Button
              label="Save as Draft"
              variant="tertiary"
              size="small"
              disabled={!selectedKeys.length}
              onClick={() => handlePositiveClick('draft')}
            />
          )}
          {isActionable.saveAndSubmit && (
            <Button
              disabled={!selectedKeys.length}
              label="Save and Submit for Approval"
              size="small"
              onClick={() => handlePositiveClick('approve')}
            />
          )}
          <Button icon={<CloseIcon />} variant="tertiary" size="small" onClick={handleClose} />
        </div>
      </div>
      <div className={styles.body_container}>
        <div className={styles.notes_wrapper}>
          <div className={styles.notes_container}>
            <Typography variant="body-semibold" color={carterColors['brand-600']}>
              {isNotActionable
                ? 'This Ad Item is awaiting approval. Further changes can be made once the current request is approved or denied.'
                : 'Review the suggestions and submit them for approval to take effect. Once approved, it will take 30 minutes to reflect.'}
            </Typography>
          </div>
          {(isAutoUpdateKeywords || isAutoUpdatePageCategories) && (
            <div className={styles.notes_container} data-warning>
              <Typography variant="body-regular" color={carterColors['text-700']}>
                To apply recommended keywords/categories, please make sure to turn off the Auto-Update toggle under
                Targeting section.
              </Typography>
            </div>
          )}
          {showMaxBidWarning && (
            <div className={styles.notes_container} data-danger>
              <Typography variant="caption-regular">
                <strong>Note: </strong> Your max bid will be adjusted to match the suggested bid
              </Typography>
            </div>
          )}
          <div className={styles.notes_container} data-helper>
            <Typography variant="caption-regular">
              <strong>Note: </strong> {AUTO_APPROVAL_HELPER_NOTE}
            </Typography>
          </div>
        </div>
        <div className={styles.suggestions_container}>
          {isBidType ? (
            <div className={styles.bid_header_container}>
              <Typography variant="body-large-semibold">Bid Suggestions</Typography>
              <div className={styles.bid_notes}>
                <Image className={styles.icon} alt="insights-icon" src={InsightsIcon} />
                <Typography variant="caption-medium" color={carterColors['text-600']}>
                  Updating your Bid could improve ad visibility and performance.
                </Typography>
              </div>
            </div>
          ) : (
            <div className={styles.recommended_header_container}>
              <Typography variant="body-large-semibold">{`Suggested Optimisations (${localRecommendations.length})`}</Typography>
              {!isNotActionable && (
                <div>
                  <CheckBox
                    checked={eligibleRecommendations.length === selectedKeys.length}
                    checkboxProps={{
                      style: {
                        color: carterColors['brand-600'],
                      },
                    }}
                    onChange={({ target }) => handleSelectAll(target.checked)}
                    label="Select all"
                  />
                </div>
              )}
            </div>
          )}
          <div className={styles.recommendations_list_container}>
            {localRecommendations.map(item => (
              <div className={styles.list_item} key={item.title}>
                <div className={styles.list_label}>
                  <CheckBox
                    hideCheckbox={isNotActionable}
                    checkboxProps={{
                      disabled: item.disabled,
                      style: {
                        color: item.disabled ? carterColors['grey-600'] : carterColors['brand-600'],
                      },
                    }}
                    checked={selectedKeys.includes(item.key)}
                    onChange={() => handleSelectionChange(item.key)}
                    label={item.title}
                  />
                  {item.impact &&
                    (() => {
                      const display = getRecommendationImpactDisplay(item.impact);
                      if (!display) return null;
                      const { percentageValues, label } = display;
                      return (
                        <div className={styles.impact_text}>
                          <div className={styles.impact_chips}>
                            {percentageValues.map((val, idx) => (
                              <>
                                <span key={idx} className={styles.impact_chip}>
                                  <Typography variant="body-medium" color={carterColors['green-700']}>
                                    {val}%
                                  </Typography>
                                  <ChevronsUpIcon size={16} color={carterColors['green-700']} />
                                </span>
                                {idx < percentageValues.length - 1 && (
                                  <span className={styles.impact_separator}>-</span>
                                )}
                              </>
                            ))}
                          </div>
                          <Typography variant="caption-regular" color={carterColors['text-700']}>
                            {label}
                          </Typography>
                        </div>
                      );
                    })()}
                </div>
                {item.current ? (
                  <div className={styles.rec_item}>
                    <Typography variant="body-regular" color={carterColors['text-600']}>
                      {item.current}
                    </Typography>
                    <ArrowRight size={20} color={carterColors['grey-800']} />
                    <Typography variant="body-medium" color={carterColors['green-700']}>
                      {item.recommended}
                    </Typography>
                  </div>
                ) : Array.isArray(item.recommended) ? (
                  <Chips
                    {...(!item.disabled && { onRemove: (chip: string) => handleChipRemove(item.key, chip) })}
                    className={styles.rec_item}
                    options={Array.isArray(item.recommended) ? item.recommended : []}
                    getLabel={item => (
                      <Typography color={carterColors['brand-600']} trimLength={30}>
                        {item}
                      </Typography>
                    )}
                  />
                ) : (
                  <div className={styles.rec_item}>
                    <Typography variant="body-medium" color={carterColors['green-700']}>
                      {item.recommended}
                    </Typography>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
