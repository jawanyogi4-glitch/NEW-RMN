import React from 'react';
import { CarterAccordion, Chip, Chips, Typography, carterColors } from 'shyftlabs-dsl';
import { UnifiedAdItem } from 'types';
import FieldItem from '@/components/field-item/field-item.component';
import { numericHelper, toTitleCase } from '@/common/helpers';
import { budgetDivideByHundred } from '@/common/social.helper';
import { getUnifiedFieldsAndValues, formatBidStrategyGoalValueDisplay } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import styles from '../../styles/ad-item-tabs/ad-item-config-tab.module.scss';
import { getInventoryDetailsForUnifiedAdItem } from '../../helper/social-ad-item-config.helper';

const AdItemConfigTabComponent = ({ adItem, configData }: { adItem: UnifiedAdItem; configData?: any }) => {
  const keywords = adItem?.context?.keywords ?? [];
  const negativeKeywords = adItem?.context?.negativeKeywords ?? [];
  const allBudgetPacing = getUnifiedFieldsAndValues(configData, 'budget_pacing');
  const budgetPacing = allBudgetPacing.find(data => data.value === adItem?.budgetPacing)?.label || adItem?.budgetPacing;
  const inventoryDetails = getInventoryDetailsForUnifiedAdItem(adItem);

  return (
    <div className={styles.aditem_cofig_container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Ad Item Config
        </Typography>
      </div>
      <CarterAccordion
        variant="secondary"
        defaultOpen={true}
        title={
          <Typography horizontalPadding="14px" variant="body-semibold" color={carterColors['text-900']}>
            Budget & Bidding
          </Typography>
        }
      >
        <div className={styles.wallet_content}>
          <FieldItem
            label="Ad Item Budget"
            value={
              adItem?.lifetimeBudget
                ? `Lifetime | $${budgetDivideByHundred(adItem?.lifetimeBudget)} (Total Budget)`
                : '--'
            }
          />
          <FieldItem
            label="Goal Bid"
            value={
              numericHelper(budgetDivideByHundred(adItem?.goalBid), {
                append: '$',
                appendPosition: 'start',
                forceTrim: true,
                trimTo: 5,
                includeZero: true,
              }) ?? '--'
            }
          />
          <FieldItem label="Budget Strategy" value={adItem?.bidStrategy ?? '--'} />
          <FieldItem
            label="Bid Strategy Goal"
            value={formatBidStrategyGoalValueDisplay(adItem?.bidStrategyGoalValue, adItem?.bidStrategy)}
          />
          <FieldItem label="Pacing Strategy" value={budgetPacing ?? '--'} />
        </div>
      </CarterAccordion>
      <CarterAccordion
        variant="secondary"
        defaultOpen={true}
        title={
          <Typography horizontalPadding="14px" variant="body-semibold" color={carterColors['text-900']}>
            Ad Item Targeting
          </Typography>
        }
      >
        <div className={styles.targeting_body}>
          <div className={styles.targeting_option_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Page Category
            </Typography>
            <div className={styles.targeting_option_wrapper}>
              <Chips fallback="--" options={adItem?.context?.categoryMappings ?? []} getLabel={item => item?.name} />
            </div>
          </div>
          <div className={styles.targeting_option_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Keywords
            </Typography>
            <div className={styles.targeting_option_wrapper}>
              <div className={styles.option_wrapper}>
                <Typography variant="body-medium" color={carterColors['text-900']} verticalPadding="10px">
                  {adItem?.context?.matchType ? `${toTitleCase(adItem?.context?.matchType)} (Positive Match)` : '--'}
                </Typography>
                <Chips
                  options={keywords ?? []}
                  fallback="--"
                  getLabel={item => (
                    <Typography color={carterColors['brand-600']} trimLength={30}>
                      {item}
                    </Typography>
                  )}
                />
              </div>
              <div className={styles.option_wrapper}>
                <Typography variant="body-medium" color={carterColors['text-900']} verticalPadding="10px">
                  {adItem?.context?.negativeMatchType
                    ? `${toTitleCase(adItem?.context?.negativeMatchType)} (Negative Match)`
                    : '--'}
                </Typography>
                <Chips
                  options={negativeKeywords ?? []}
                  fallback="--"
                  getLabel={item => (
                    <Typography color={carterColors['brand-600']} trimLength={30}>
                      {item}
                    </Typography>
                  )}
                />
              </div>
            </div>
          </div>
          <div className={styles.targeting_option_container}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Demographics
            </Typography>
            <div className={styles.targeting_option_wrapper}>
              <div className={styles.option_wrapper}>
                {Number(adItem?.geographies?.length) > 0 ? (
                  <Chips
                    className={styles.chip_item}
                    options={adItem?.geographies ?? []}
                    getLabel={item => (
                      <Typography color={carterColors['brand-600']} trimLength={30}>
                        {[item?.city, item?.state, item?.country].filter(Boolean).join(', ') || '--'}
                      </Typography>
                    )}
                  />
                ) : (
                  '--'
                )}
              </div>
            </div>
          </div>
          <div className={styles.device_gender_age}>
            <div className={styles.targeting_option_container}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Platforms
              </Typography>
              <div className={styles.targeting_option_wrapper}>
                <div className={styles.option_wrapper}>
                  {Number(adItem?.devices?.length) > 0 ? (
                    <Chips
                      className={styles.chip_item}
                      options={adItem?.devices ?? []}
                      getLabel={item => (
                        <Typography color={carterColors['brand-600']} trimLength={30}>
                          {item}
                        </Typography>
                      )}
                    />
                  ) : (
                    'All'
                  )}
                </div>
              </div>
            </div>
            <div className={styles.targeting_option_container}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Gender
              </Typography>
              <div className={styles.targeting_option_wrapper}>
                <div className={styles.option_wrapper}>
                  {Number(adItem?.genders?.length) > 0 ? (
                    <Chips
                      className={styles.chip_item}
                      options={adItem?.genders ?? []}
                      getLabel={item => (
                        <Typography color={carterColors['brand-600']} trimLength={30}>
                          {item}
                        </Typography>
                      )}
                    />
                  ) : (
                    'All'
                  )}
                </div>
              </div>
            </div>
            <div className={styles.targeting_option_container}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Age
              </Typography>
              <div className={styles.targeting_option_wrapper}>
                <div className={styles.option_wrapper}>
                  {adItem?.minAge != null || adItem?.maxAge != null ? (
                    <Chip
                      label={
                        adItem?.minAge && adItem?.maxAge
                          ? `${adItem?.minAge} - ${adItem?.maxAge === 75 ? '75+' : adItem?.maxAge}`
                          : adItem?.minAge
                          ? `${adItem?.minAge}`
                          : `${adItem?.maxAge === 75 ? '75+' : adItem?.maxAge}`
                      }
                    />
                  ) : (
                    '13-75+'
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </CarterAccordion>
      <CarterAccordion
        defaultOpen={true}
        variant="secondary"
        title={
          <Typography horizontalPadding="14px" variant="body-semibold" color={carterColors['text-900']}>
            Placement and Inventory
          </Typography>
        }
      >
        <div className={styles.targeting_body}>
          {inventoryDetails.map(item => (
            <div key={item.label} className={styles.targeting_option_container}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                {item.label}
              </Typography>
              <div className={styles.targeting_option_wrapper}>
                <div className={styles.option_wrapper}>
                  <Chips
                    className={styles.chip_item}
                    options={item.value ?? []}
                    fallback="--"
                    getLabel={item => (
                      <Typography color={carterColors['brand-600']} trimLength={30}>
                        {item}
                      </Typography>
                    )}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CarterAccordion>
    </div>
  );
};

export default AdItemConfigTabComponent;
