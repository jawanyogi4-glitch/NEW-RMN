import { carterColors, Chips, Typography } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import { AdItem, BidType, BudgetType, GoalType, TargetingSourceType } from 'types';
import FieldItem from '@/components/field-item/field-item.component';
import { AI_TOOLTIP_TITLE, BOOLEAN_ENUM } from '@/common/constants';
import { numericHelper, sortArrayV2, toTitleCase } from '@/common/helpers';
import { GOAL_OPTIONS } from '@/common/picker-options';
import { useAdItemHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { buildPageCategoryChipLists } from '@/modules/creatives/helper/use-creative-details-drawer.hook';
import { useAdItemDetailsView } from '../../context/ad-item-details-view.context';
import styles from './ad-item-configs.module.scss';
import AdItemTargetingWrapper from './ad-item-targeting-wrapper/ad-item-targeting-wrapper.component';
import AdItemConfigWrapper from './ad-item-config-wrapper/ad-item-config-wrapper.component';

const AdItemConfigs = () => {
  const { adItem, canEditAdItem } = useAdItemDetailsView();
  const { handleAdItemEdit } = useAdItemHelper();
  const { enableSharedWallet } = useFeatureFlag();

  const configs = useMemo(() => {
    const fieldItems = [];
    if (adItem?.id) {
      fieldItems.push(
        {
          label: 'Name',
          value: adItem.name,
        },
        {
          label: 'Platform',
          value: (
            <Chips options={sortArrayV2(adItem.platformsMapping ?? [])} getLabel={item => item.name} fallback="--" />
          ),
        },
        {
          label: 'Page Type',
          value: <Chips options={sortArrayV2(adItem.pageType ?? [])} fallback="--" />,
        },
        {
          label: 'Creative Size',
          value: <Chips options={adItem.adSize ?? []} fallback="--" />,
        },
        {
          label: 'Ad Pacing',
          value: adItem.pacingWeight,
        },
        {
          label: 'Conquest',
          value: adItem.isConquest ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO,
        },
        {
          label: 'Frequency Capping',
          value: adItem.isFreqCapEnabled ? `Yes, ${adItem.freqCapPerUser}` : 'No',
        },
        {
          label: 'Custom ID',
          value: adItem.customId ?? '--',
        },
        {
          label: 'Selected Placements',
          value: (
            <Chips
              options={sortArrayV2(adItem?.placementsMapping ?? [])}
              className={styles.chip_item}
              getLabel={item => item.name}
              fallback="--"
            />
          ),
        },
        {
          label: 'Selected Ad Units',
          value: (
            <Chips
              options={sortArrayV2(adItem?.adSlotsMapping ?? [])}
              className={styles.chip_item}
              getLabel={item => item.name}
              fallback="--"
            />
          ),
        },
      );
    }
    return fieldItems;
  }, [adItem]);

  const budgetItems = useMemo(() => {
    const items = [];
    if (adItem?.id) {
      const perDayBudgetText =
        adItem.budgetType === BudgetType.Daily
          ? `| ${numericHelper(adItem?.perDayBudget as number, {
              append: '$',
              trimTo: 5,
              includeZero: true,
            })} (per day)`
          : '';
      const totalBudgetText = `| ${numericHelper(adItem.totalBudget as number, {
        append: '$',
        includeZero: true,
        trimTo: 5,
      })} (Total Budget)`;
      items.push({
        label: 'Wallet',
        value: adItem.walletName,
      });
      if (enableSharedWallet && adItem.sharedWalletName) {
        items.push({
          label: 'Shared Wallet',
          value: adItem.sharedWalletName,
        });
      }
      items.push(
        {
          label: 'Ad Item Budget',
          value: `${toTitleCase(adItem.budgetType as string)} ${perDayBudgetText} ${totalBudgetText}`,
        },
        { label: 'Bidding Strategy', value: GOAL_OPTIONS[adItem.goalType as GoalType].label },
        {
          label: 'Bid Type',
          value: `${toTitleCase(adItem.bidType as string)} ${
            adItem?.maxBidAmount && adItem?.bidType === BidType.Dynamic
              ? `(Max Bid: ${numericHelper(adItem.maxBidAmount, { append: '$', shorten: true })})`
              : ''
          }`,
        },
        {
          label: 'Goal Target',
          value: numericHelper(adItem?.goalTarget as number, {
            append: '$',
            trimTo: 5,
            includeZero: true,
          }),
        },
      );
      if (adItem.dailyUpperLimitFlag) {
        items.push({
          label: 'Daily Spend Target',
          value: numericHelper(adItem?.dailyUpperLimitAmount as number, { append: '$', shorten: true }),
        });
      }
    }
    return items;
  }, [adItem, enableSharedWallet]);

  const targetingItems = useMemo(() => {
    const items = {
      demographics: [],
      pageCategories: [],
      pageCategoriesExact: [],
      keywords: [],
      keywordType: '',
      excludedKeywordType: '',
      excludedKeywords: [],
      cohorts: [],
      keyValues: [],
    };
    if (adItem) {
      const { exact: pageCategoriesExact, broad: pageCategories } = buildPageCategoryChipLists(
        adItem?.pageCategoryMapping ?? [],
        adItem.pageCategoriesResponse ?? [],
        adItem.pageCategoriesExactResponse ?? [],
      );
      return {
        ...items,
        demographics: sortArrayV2(adItem?.demographics ?? [], 'city')?.map(
          item => `${item?.city}, ${item?.state}, ${item?.country}`,
        ),
        pageCategories: sortArrayV2(pageCategories, 'value.name'),
        pageCategoriesExact: sortArrayV2(pageCategoriesExact, 'value.name'),
        keywordType: adItem.keywordType ? toTitleCase(adItem.keywordType ?? '') : undefined,
        keywords: sortArrayV2(adItem.keywordsResponse ?? [], 'value'),
        excludedKeywordType: adItem.excludeKeywordType ? toTitleCase(adItem.excludeKeywordType) : undefined,
        excludedKeywords: sortArrayV2(adItem.excludedKeywordsResponse ?? [], 'value'),
        cohorts: sortArrayV2(adItem.cohortMapping ?? []),
        keyValues: sortArrayV2(adItem.keyValues ?? []),
      };
    }
    return items;
  }, []);

  const handleEdit = (section?: string) =>
    handleAdItemEdit(adItem as AdItem, section ? { validate: true, section } : undefined);

  return (
    <div className={styles.container}>
      <Typography variant="h3-semibold" color={carterColors['text-900']}>
        Ad Item Config
      </Typography>

      <AdItemConfigWrapper title="Ad Item Specifications" {...(canEditAdItem && { handleEdit })}>
        <div className={styles.section_body}>
          {configs.map(configItem => (
            <FieldItem key={configItem.label} {...configItem} />
          ))}
        </div>
      </AdItemConfigWrapper>

      <AdItemConfigWrapper title="Budget" {...(canEditAdItem && { handleEdit: () => handleEdit('budget') })}>
        <div className={styles.section_body}>
          {budgetItems.map(configItem => (
            <FieldItem key={configItem.label} {...configItem} />
          ))}
        </div>
      </AdItemConfigWrapper>

      <AdItemConfigWrapper
        title="Audience Targeting"
        {...(canEditAdItem && { handleEdit: () => handleEdit('targeting') })}
      >
        <div className={styles.section_body_audience}>
          <AdItemTargetingWrapper title="Page Category">
            <div className={styles.audience_sub_section}>
              <Typography variant="body-medium" color={carterColors['text-900']}>
                Exact Match
              </Typography>
              <Chips
                options={targetingItems.pageCategoriesExact}
                getLabel={item => item.value}
                aiGenerated={item => item.targetingSourceType === TargetingSourceType.Auto}
                aiTooltipTitle={AI_TOOLTIP_TITLE.PAGE_CATEGORY}
                fallback="--"
              />
            </div>
            <div className={styles.audience_sub_section}>
              <Typography variant="body-medium" color={carterColors['text-900']}>
                Broad Match
              </Typography>
              <Chips
                options={targetingItems.pageCategories}
                getLabel={item => item.value}
                aiGenerated={item => item.targetingSourceType === TargetingSourceType.Auto}
                aiTooltipTitle={AI_TOOLTIP_TITLE.PAGE_CATEGORY}
                fallback="--"
              />
            </div>
          </AdItemTargetingWrapper>

          <AdItemTargetingWrapper title="Keywords">
            <div className={styles.audience_sub_section}>
              <Typography variant="body-medium" color={carterColors['text-900']}>
                Positive Match {targetingItems.keywordType ? `(${targetingItems.keywordType})` : ''}
              </Typography>
              <Chips
                options={targetingItems.keywords}
                getLabel={item => item.value}
                aiGenerated={item => item.targetingSourceType === TargetingSourceType.Auto}
                aiTooltipTitle={AI_TOOLTIP_TITLE.KEYWORD}
                fallback="--"
              />
            </div>
            <div className={styles.audience_sub_section}>
              <Typography variant="body-medium" color={carterColors['text-900']}>
                Negative Match {targetingItems.excludedKeywordType ? `(${targetingItems.excludedKeywordType})` : ''}
              </Typography>
              <Chips
                options={targetingItems.excludedKeywords}
                getLabel={item => item.value}
                aiGenerated={item => item.targetingSourceType === TargetingSourceType.Auto}
                aiTooltipTitle={AI_TOOLTIP_TITLE.KEYWORD}
                fallback="--"
              />
            </div>
          </AdItemTargetingWrapper>

          <AdItemTargetingWrapper title="Demographics">
            <Chips options={targetingItems.demographics} fallback="--" />
          </AdItemTargetingWrapper>

          <AdItemTargetingWrapper title="Key/Values & Cohort">
            {adItem?.keyValues?.map(item => (
              <div key={item?.name} className={styles.audience_sub_section}>
                <Typography variant="body-medium" color={carterColors['text-900']}>
                  {item?.name}
                </Typography>
                <Chips options={sortArrayV2(item?.values ?? [])} fallback="--" />
              </div>
            ))}
            <div className={styles.audience_sub_section}>
              <Typography variant="body-medium" color={carterColors['text-900']}>
                Audience Cohort
              </Typography>
              <Chips options={targetingItems.cohorts} getLabel={item => item.name} fallback="--" />
            </div>
          </AdItemTargetingWrapper>
        </div>
      </AdItemConfigWrapper>
    </div>
  );
};

export default AdItemConfigs;
