import {
  AdItem,
  AdItemEstimateFilter,
  AdItemInput,
  AdItemType,
  ApprovalRules,
  AudienceTargetExcludeKeywordType,
  AudienceTargetIncludeKeywordType,
  BidType,
  BudgetType,
  Campaign,
  CreativeInput,
  GetAdItemApprovalRulesMutationVariables,
  GoalType,
  Maybe,
  PageCategory,
  PacingWeight,
  Product,
  ProductCreativeInput,
  ProductItemGroup,
  TargetingSourceType,
} from 'types';
import { keyBy, mergeWith, values } from 'lodash';
import BigNumber from 'bignumber.js';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { AD_TYPE_OPTIONS } from '@/common/picker-options';
import DateTimeParser from '@/lib/date-time-parser';
import WalletService from '@/services/wallet/wallet.service';
import MediaService from '@/services/media/media.service';
import { showAlert } from '@/redux/actions';
import PageCategoryService from '@/services/page-category/page-category.service';
import { numericHelper } from '@/common/helpers';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import AdItemService from '@/services/ad-item/ad-item.service';
import { createDefaultKeyValue, generateRowId } from '../component/sections/common/targeting-keyvalues-form.component';
import styles from '../styles/ad-item-form.module.scss';
import { getCreativeSizeForAdItem } from './ad-item-form-list.helper';
import { AdItemFormInput } from './ad-item-form-types';
import { PageCategoryWithExact } from './ad-unit-placement-field.helper';

const configurationKeys: Array<keyof AdItem> = [
  'type',
  'name',
  'startDate',
  'endDate',
  'priority',
  'adSize',
  'platformIds',
  'pageType',
  'pacingWeight',
  'isFreqCapEnabled',
  'freqCapPerUser',
  'adSlotIds',
  'placementIds',
  'isConquest',
  'customId',
];
const budgetKeys: Array<keyof AdItem> = [
  'walletId',
  'budgetType',
  'perDayBudget',
  'totalBudget',
  'goalType',
  'bidType',
  'maxBidAmount',
  'goalTarget',
  'dailyUpperLimitFlag',
  'dailyUpperLimitAmount',
  'sharedWalletId',
];
const targetAudienceKeys: Array<keyof AdItem> = [
  'demographics',
  'keywordType',
  'excludeKeywordType',
  'keyValues',
  'cohortList',
  'autoUpdatePageCategories',
  'autoUpdateKeywords',
  'isTargetingSystemGenerated',
];

type TInitialValueConfigs = {
  isAdvertiser?: boolean;
  timeZone?: string;
  campaign?: Campaign;
};

export const getAdItemInitialValues = async (
  prevData?: Maybe<AdItem>,
  configs: TInitialValueConfigs = {
    isAdvertiser: false,
    timeZone: '',
  },
) => {
  const { isAdvertiser, timeZone = '', campaign } = configs;
  const startDate = DateTimeParser.tz(timeZone)
    .add(1, 'hour')
    .set('minute', 0)
    .set('seconds', 0)
    .set('milliseconds', 0)
    .utc();
  const endDate = DateTimeParser.tz(timeZone).add(1, 'hour').endOf('day').set('milliseconds', 0).utc();

  const InitialValues = {
    type: isAdvertiser ? AD_TYPE_OPTIONS[2].value : AD_TYPE_OPTIONS[0].value,
    name: '',
    advertiserId: campaign?.advertiserId,
    startDate,
    endDate,
    priority: 3,
    adSize: getCreativeSizeForAdItem(
      isAdvertiser ? (AD_TYPE_OPTIONS[2].value as AdItemType) : (AD_TYPE_OPTIONS[0].value as AdItemType),
    ),
    platformIds: [],
    pageType: [],
    pacingWeight: PacingWeight.Uniform,
    freqCapPerUser: 0,
    adSlotIds: [],
    placementIds: [],
    isFreqCapEnabled: false,
    isConquest: false,
    customId: null,

    wallet: '',
    budgetType: BudgetType.Lifetime,
    perDayBudget: 100,
    totalBudget: 100,
    dailyUpperLimitFlag: false,
    goalType: isAdvertiser ? GoalType.Cpc : GoalType.Cpm,
    bidType: BidType.Fixed,
    maxBidAmount: '',
    goalTarget: 10,

    pageCategoriesInput: [],
    pageCategoriesExactInput: [],
    demographics: [],
    keywordType: isAdvertiser
      ? AudienceTargetIncludeKeywordType.PhraseMatch
      : AudienceTargetIncludeKeywordType.BroadMatch,
    keywordsInput: [],
    excludedKeywordsInput: [],
    excludeKeywordType: AudienceTargetExcludeKeywordType.ExactMatch,
    keyValues: [createDefaultKeyValue()],
    autoUpdatePageCategories: false,
    autoUpdateKeywords: false,
    isTargetingSystemGenerated: false,
  };

  let configurationValues = configurationKeys.reduce(
    (curr, item) => ({
      ...curr,
      [item]: prevData?.[item] ?? InitialValues[item as keyof typeof InitialValues],
    }),
    {},
  );

  const basePayload = {
    id: prevData?.id as string,
    campaignName: prevData?.campaignName ?? '',
    advertiserId: prevData?.advertiserId ?? campaign?.advertiserId,
    endDate:
      prevData?.id && !DateUtils.isEOD(prevData.endDate || InitialValues.endDate, timeZone)
        ? DateTimeParser.utc(prevData?.endDate).add(1, 'second')
        : prevData?.endDate || InitialValues.endDate,
    adSize: prevData
      ? prevData?.type !== AdItemType.Display
        ? getCreativeSizeForAdItem(prevData?.type as AdItemType)
        : prevData.adSize?.map(item => ({ label: item as string, value: item as string })) ?? []
      : InitialValues.adSize,
  };

  configurationValues = {
    ...configurationValues,
    adSlotIds: prevData?.adSlotsMapping ?? (configurationValues as any).adSlotIds,
    placementIds: prevData?.placementsMapping ?? (configurationValues as any).placementIds,
    platformIds: prevData?.platformsMapping
      ? prevData?.platformsMapping.map(item => ({ label: item.name, value: `${item.id}` }))
      : (configurationValues as any).platformIds,
  };

  const budgetValues: any = budgetKeys.reduce(
    (curr, item) => ({ ...curr, [item]: prevData?.[item] ?? InitialValues[item as keyof typeof InitialValues] }),
    {},
  );

  let targetAudienceValues: any = targetAudienceKeys.reduce(
    (curr, item) => ({
      ...curr,
      [item]: prevData?.[item] ?? InitialValues[item as keyof typeof InitialValues],
    }),
    {},
  );

  targetAudienceValues.pageCategoriesInput = [];
  targetAudienceValues.pageCategoriesExactInput = [];
  targetAudienceValues.keywordsInput = [];
  targetAudienceValues.excludedKeywordsInput = [];

  if (budgetValues.walletId) {
    const walletService = new WalletService();
    const walletDetails = await walletService.applicableWalletsForCampaign({
      page: 1,
      pageSize: 1,
      filters: { walletIds: [budgetValues.walletId], advertiserId: basePayload.advertiserId as string },
    });
    delete budgetValues.walletId;
    budgetValues.wallet = walletDetails.data?.applicableWalletsForCampaign?.content?.[0];
  }

  if (targetAudienceValues.cohortList?.length) {
    targetAudienceValues.cohortList = prevData?.cohortMapping?.map(item => ({ ...item, id: `${item.id}` })) ?? [];
  }

  if (Number(prevData?.pageCategoriesResponse?.length) > 0 || Number(prevData?.pageCategoriesExactResponse?.length)) {
    const pageCategoryService = new PageCategoryService();
    if (Number(prevData?.pageCategoriesResponse?.length) > 0) {
      const pageCategoriesResponse = await pageCategoryService.getPageCategories({
        page: 1,
        pageSize: prevData?.pageCategoriesResponse?.length,
        filters: {
          sourceIds: prevData?.pageCategoriesResponse?.map(item => item.value) ?? [],
        },
      });
      targetAudienceValues.pageCategoriesInput =
        pageCategoriesResponse.data?.pageCategories.content.map(item => ({
          category: item as PageCategory,
          targetingSourceType: prevData?.pageCategoriesResponse?.find(response => response.value === item?.sourceId)
            ?.targetingSourceType,
        })) ?? [];
    }

    if (Number(prevData?.pageCategoriesExactResponse?.length) > 0) {
      const pageCategoryExactResponse = await pageCategoryService.getPageCategories({
        page: 1,
        pageSize: prevData?.pageCategoriesExactResponse?.length,
        filters: {
          sourceIds: prevData?.pageCategoriesExactResponse?.map(item => item.value) ?? [],
        },
      });
      targetAudienceValues.pageCategoriesExactInput =
        pageCategoryExactResponse.data?.pageCategories.content.map(item => ({
          category: item as PageCategory,
          targetingSourceType: prevData?.pageCategoriesExactResponse?.find(
            response => response.value === item?.sourceId,
          )?.targetingSourceType,
        })) ?? [];
    }
  }

  if (Number(prevData?.keywordsResponse?.length) > 0) {
    targetAudienceValues.keywordsInput =
      prevData?.keywordsResponse?.map(item => ({
        value: item.value,
        targetingSourceType: item.targetingSourceType,
      })) ?? [];
  }

  if (Number(prevData?.excludedKeywordsResponse?.length) > 0) {
    targetAudienceValues.excludedKeywordsInput =
      prevData?.excludedKeywordsResponse?.map(item => ({
        value: item.value,
        targetingSourceType: item.targetingSourceType,
      })) ?? [];
  }

  if (!targetAudienceValues.keyValues?.length) {
    targetAudienceValues.keyValues = [createDefaultKeyValue()];
  } else {
    targetAudienceValues.keyValues = targetAudienceValues.keyValues.map((item: any) => ({
      ...item,
      _rowId: item._rowId ?? generateRowId(),
    }));
  }

  return { ...configurationValues, ...budgetValues, ...targetAudienceValues, ...basePayload };
};

export const MAX_BUDGET_AMOUNT = 999999999999999;

export const getAdItemEstimatesPanelState = (
  values: AdItemFormInput,
  timeZone: string,
): { payload?: AdItemEstimateFilter; warning?: string } => {
  if (!values.startDate || !values.endDate) {
    return { payload: undefined, warning: 'Please select Start Date and End Date to view Ad Item Estimates.' };
  }

  const startDateUTC = DateUtils.getStartDateInUTC(values.startDate, timeZone);
  const endDateUTC = DateUtils.getEndDateInUTC(values.endDate, timeZone);

  if (!startDateUTC || !endDateUTC) {
    return { payload: undefined, warning: 'Please select Start Date and End Date to view Ad Item Estimates.' };
  }

  if (!DateTimeParser(startDateUTC).isBefore(DateTimeParser(endDateUTC))) {
    return { payload: undefined, warning: 'End date must be after Start date to view Ad Item Estimates.' };
  }

  const totalBudget = getAdItemLifetimeBudget(values);

  if (!totalBudget) {
    return { payload: undefined, warning: 'Please enter Budget to view Ad Item Estimates.' };
  }

  if (totalBudget > MAX_BUDGET_AMOUNT) {
    return { payload: undefined, warning: 'Budget exceeds allowed maximum. Please reduce budget to view estimates.' };
  }

  if (!Number(values.goalTarget)) {
    return { payload: undefined, warning: 'Please enter Goal Target to view Ad Item Estimates.' };
  }

  const categories = [];
  if (values.pageCategoriesInput?.length) {
    categories.push(...values.pageCategoriesInput.map(item => item.category.sourceId));
  }
  if (values.pageCategoriesExactInput?.length) {
    categories.push(...values.pageCategoriesExactInput.map(item => item.category.sourceId));
  }

  return {
    payload: {
      type: values.type,
      startDate: startDateUTC,
      endDate: endDateUTC,
      totalBudget,
      goalType: values.goalType,
      pacingWeight: values.pacingWeight,
      bidType: values.bidType,
      budgetType: values.budgetType,
      goalTarget: Number(values.goalTarget),
      ...(values.keywordsInput?.length && {
        keywords: values.keywordsInput.map(item => item.value),
      }),
      ...(categories.length && {
        categories,
      }),
    },
    warning: undefined,
  };
};

export const getAdItemDayDifference = (startDate: any, endDate: any) => {
  const startDateParsed = DateTimeParser(startDate);
  const endDateParsed = DateTimeParser(endDate);

  let differenceInHours = endDateParsed.diff(startDateParsed, 'hours');
  differenceInHours = Math.ceil(differenceInHours / 24);

  return Math.max(differenceInHours, 1);
};

export const getAdItemLifetimeBudget = (values: AdItemFormInput): number =>
  values.budgetType === BudgetType.Daily
    ? Number(values.perDayBudget) * getAdItemDayDifference(values?.startDate, values?.endDate)
    : Number(values.totalBudget);

export const getAdItemEstimatesNote = (values: AdItemFormInput): string => {
  const lifetimeBudget = getAdItemLifetimeBudget(values);
  const formattedLifetimeBudget = numericHelper(lifetimeBudget, { append: '$', includeZero: true });

  if (values.budgetType === BudgetType.Daily) {
    const formattedPerDayBudget = numericHelper(Number(values.perDayBudget), { append: '$', includeZero: true });
    return `Estimates are based on your lifetime budget of ${formattedLifetimeBudget} (${formattedPerDayBudget} per Day)`;
  }

  return `Estimates are based on your lifetime budget of ${formattedLifetimeBudget}`;
};

export const validateAdItemBudgetForm = (
  formValues: AdItemFormInput,
  extraData: Partial<{
    prevData: Maybe<AdItem>;
  }>,
) => {
  const { prevData } = extraData;
  let errorsObj: Partial<Record<keyof AdItemFormInput, string>> = {};
  if (!formValues.wallet) {
    errorsObj = { wallet: 'Please select Wallet' };
  }
  if (!formValues.budgetType) {
    errorsObj = { ...errorsObj, budgetType: 'Please select budget type' };
  }
  if (!formValues.goalType) {
    errorsObj = { ...errorsObj, goalType: 'Please select Goal Type' };
  }
  if (!formValues.bidType) {
    errorsObj = { ...errorsObj, bidType: 'Please select Bid Type' };
  }
  if (!formValues.goalTarget) {
    errorsObj = { ...errorsObj, goalTarget: 'Please enter Goal Target' };
  }
  if (formValues.maxBidAmount) {
    if (Number(formValues.maxBidAmount < 0)) {
      errorsObj = { ...errorsObj, maxBidAmount: 'Max bid amount should be more than 0' };
    }
  }
  if (Number(formValues.goalTarget) <= 0) {
    errorsObj = { ...errorsObj, goalTarget: 'Goal target should be more than 0' };
  }

  const isDaily = formValues.budgetType === BudgetType.Daily;
  const inputAmount = isDaily ? formValues.perDayBudget : formValues.totalBudget;
  if (Number(inputAmount) <= 0) {
    errorsObj = { ...errorsObj, totalBudget: 'Total budget should be more than 0' };
  }

  const numberOfDays = isDaily ? getAdItemDayDifference(formValues?.startDate, formValues?.endDate) : 1;
  const spentAmount = Number(prevData?.adSpent ?? 0);
  const calculatedAmount = isDaily
    ? numberOfDays * Number(formValues?.perDayBudget ?? 0)
    : Number(formValues.totalBudget);
  const walletCurrentBalance = Number(formValues.wallet?.currentBalance);
  const prevCalculatedAmount = Number(prevData?.totalBudget);
  const isSameWallet = formValues.wallet?.id === prevData?.walletId;
  const isSameAmount = calculatedAmount === prevCalculatedAmount;

  if (!isSameAmount && spentAmount > calculatedAmount) {
    errorsObj = {
      ...errorsObj,
      totalBudget: 'Total budget can not be less than spent amount',
    };
  }

  if (isSameWallet) {
    const amountDifference = Number((calculatedAmount - prevCalculatedAmount).toFixed(5));
    if (amountDifference && !errorsObj.totalBudget) {
      if (walletCurrentBalance < amountDifference) {
        errorsObj = {
          ...errorsObj,
          totalBudget: `Total budget exceeds wallet balance.(Projected Budget = ${numericHelper(amountDifference, {
            append: '$',
            trimTo: 5,
          })})`,
        };
      }
    }
  } else {
    const newCalculatedAmount = Number((calculatedAmount - spentAmount).toFixed(5));
    if (newCalculatedAmount > walletCurrentBalance) {
      let errorMessage = 'Total budget exceeds wallet balance.';
      if (numberOfDays > 1) {
        errorMessage += `(ie. $${newCalculatedAmount})`;
      }
      errorsObj = {
        ...errorsObj,
        totalBudget: errorMessage,
      };
    }
  }

  if (Number(formValues.goalTarget) > Number(calculatedAmount)) {
    errorsObj = {
      ...errorsObj,
      goalTarget: `Goal target should be less than or equal to total budget (ie. ${calculatedAmount})`,
    };
  }

  if (!isDaily && formValues.dailyUpperLimitFlag) {
    const upperLimitAmount = Number(formValues.dailyUpperLimitAmount);
    const minimumLimit = calculatedAmount / getAdItemDayDifference(formValues?.startDate, formValues?.endDate);

    if (upperLimitAmount > calculatedAmount) {
      errorsObj = {
        ...errorsObj,
        dailyUpperLimitAmount: 'Upper Limit Amount can not be more than Total Budget',
      };
    } else if (upperLimitAmount < minimumLimit) {
      errorsObj = {
        ...errorsObj,
        dailyUpperLimitAmount: `Upper Limit Amount should be more than per day consumption (ie. ${minimumLimit.toFixed(
          3,
        )})`,
      };
    }

    if (Number(formValues.goalTarget) > upperLimitAmount) {
      errorsObj = {
        ...errorsObj,
        goalTarget: 'Goal target should be less than Daily Spend Target Amount',
      };
    }
  }

  if (formValues.bidType === BidType.Dynamic && Number(formValues?.maxBidAmount) < Number(formValues?.goalTarget)) {
    errorsObj = {
      ...errorsObj,
      maxBidAmount: 'Max Bid Amount should be more than Goal',
    };
  }
  return errorsObj;
};

const getAdItemTotalBudget = (values: {
  budgetType: BudgetType;
  startDate: string;
  endDate: string;
  perDayBudget?: number;
  totalBudget?: number;
}) => {
  if (values.budgetType === BudgetType.Daily) {
    return BigNumber(values.perDayBudget as number)
      .multipliedBy(getAdItemDayDifference(values.startDate, values.endDate))
      .decimalPlaces(5, BigNumber.ROUND_DOWN)
      .toNumber();
  }
  return Number(values.totalBudget);
};

export const getAdItemPayload = (
  values: AdItemFormInput,
  campaign?: Campaign,
  configs: { timeZone?: string } = {},
): AdItemInput => {
  const { timeZone } = configs;
  const payload: AdItemInput = {
    // base payload
    campaignId: campaign?.id as string,

    // configuration payload
    name: values.name as string,
    startDate: DateUtils.getStartDateInUTC(values.startDate, timeZone) as string,
    endDate: DateUtils.getEndDateInUTC(values.endDate, timeZone) as string,
    type: values.type as AdItemType,
    platformIds: values.platformIds?.map(item => item.value),
    pageType: values.pageType,
    adSize: values.adSize?.map(item => item.value) ?? [],
    priority: values.priority,
    pacingWeight: values?.pacingWeight,
    customId: values.customId,
    isFreqCapEnabled: !!values.isFreqCapEnabled,
    freqCapPerUser: Number(values.freqCapPerUser),
    isConquest: !!values.isConquest,
    adSlotIds: values.adSlotIds?.length ? values.adSlotIds?.map(item => `${item.id}`) : null,
    placementIds: values.placementIds?.length ? values.placementIds?.map(item => `${item.id}`) : null,

    // budget payload
    walletId: values.wallet?.id,
    budgetType: values.budgetType,
    ...(values.budgetType === BudgetType.Daily
      ? {
          perDayBudget: Number(values.perDayBudget),
          totalBudget: getAdItemTotalBudget({
            budgetType: values.budgetType,
            startDate: values.startDate,
            endDate: values.endDate,
            perDayBudget: values.perDayBudget,
            totalBudget: values.totalBudget,
          }),
        }
      : {
          perDayBudget: null,
          totalBudget: Number(values.totalBudget),
        }),
    goalType: values.goalType as GoalType,
    bidType: values.bidType as BidType,
    ...(values.bidType === BidType.Dynamic && {
      maxBidAmount: Number(values.maxBidAmount),
    }),
    goalTarget: Number(values.goalTarget),
    ...(values.budgetType === BudgetType.Lifetime &&
      values.dailyUpperLimitFlag && {
        dailyUpperLimitAmount: Number(values.dailyUpperLimitAmount),
        dailyUpperLimitFlag: true,
      }),

    // targeting payload
    pageCategoriesInput: (values.pageCategoriesInput ?? []).map(item => ({
      value: item.category.sourceId,
      targetingSourceType: item.targetingSourceType,
    })),
    pageCategoriesExactInput: (values.pageCategoriesExactInput ?? []).map(item => ({
      value: item.category.sourceId,
      targetingSourceType: item.targetingSourceType,
    })),
    ...(values.demographics?.length && {
      demographics: values.demographics.map(item => ({
        city: item.city,
        state: item.state,
        country: item.country,
      })),
    }),
    ...(values.keywordsInput?.length
      ? {
          keywordsInput: values.keywordsInput,
          keywordType: values.keywordType,
        }
      : {
          keywordsInput: null,
          keywordType: null,
        }),
    ...(values.excludedKeywordsInput?.length
      ? {
          excludedKeywordsInput: values.excludedKeywordsInput,
          excludeKeywordType: values.excludeKeywordType,
        }
      : {
          excludedKeywordsInput: null,
          excludeKeywordType: null,
        }),
    ...(values.keyValues?.length && {
      keyValues: values.keyValues
        .filter(item => item.name)
        .map(item => ({
          name: item.name,
          targetingKey: item.targetingKey,
          type: item.type,
          values: item.values as string[],
        })),
    }),
    ...(values.cohortList?.length && {
      cohortList: values.cohortList.map(item => Number(item.id)),
    }),
    autoUpdatePageCategories: values.autoUpdatePageCategories,
    autoUpdateKeywords: values.autoUpdateKeywords,
    isTargetingSystemGenerated: values.isTargetingSystemGenerated || false,
  };
  return payload;
};

export const getCreativeAutoCompletePayload = ({
  adItem,
  product,
}: {
  adItem: AdItemInput;
  product: Product;
}): ProductCreativeInput => {
  return {
    name: `${adItem.name}_${product.name}`,
    productId: product.id,
    keywordType: null,
    excludeKeywordType: null,
    keywords: null,
    excludedKeywords: null,
    pageCategories: null,
    pageCategoriesExact: null,
    autoUpdatePageCategories: false,
    autoUpdateKeywords: false,
    isTargetingSystemGenerated: false,
    contentUrl: product.thumbnail,
  };
};

export const getTargetingModeSelectionContent = () => {
  return [
    {
      title: 'Targeting Mode Selection',
      subTitle: 'You can choose only one targeting mode:',
      content: [
        <>
          <strong>Ad Item Targeting </strong> applies the same targeting settings to all creatives in the ad item.
        </>,
        <>
          <strong>Creative Level Targeting</strong> assigns separate targeting to each creative. When selected, no
          targeting will be applied at the ad item level.
        </>,
        <>
          You can select a maximum of <strong>50 products</strong>.
        </>,
      ],
    },
  ];
};

export const getAdvertiserTargetingModeSelectionContent = () => {
  return [
    {
      title: 'Targeting Mode Selection',
      subTitle:
        'Creative Level Targeting assigns separate targeting to each creative. When selected, no targeting will be applied at the ad item level.',
      content: [],
    },
  ];
};

export const getAutoFillTargetingModeSelectionContent = (isAdvertiser?: boolean) => {
  if (isAdvertiser) {
    return getAdvertiserTargetingModeSelectionContent();
  }
  return getTargetingModeSelectionContent();
};

export const getPageCategoryTargetingInfoContent = (mode?: 'ad-item' | 'creative') => {
  if (mode === 'ad-item') {
    return [
      {
        title: 'Match Types (Toggle)',
        content: [
          <>
            <strong>Exact:</strong> Ad Item delivers <strong>only on the selected category</strong>
            <br />
            Example: "Dog &gt; Dog Food" will <strong>not</strong> match "Dog &gt; Dog Food &gt; Dry Dog Food".
          </>,
          <>
            <strong>Broad:</strong> Ad Item delivers on the <strong>selected category and all child categories.</strong>
            <br />
            Example: "Dog &gt; Dog Food" will also match "Dog &gt; Dog Food &gt; Dry Dog Food", etc.
          </>,
        ],
      },
      {
        title: 'Behavior',
        content: (
          <>
            When Category targeting is set at the <strong>Ad Item</strong> level. If matched,{' '}
            <strong>all creatives</strong> under the Ad Item are eligible for delivery.
          </>
        ),
      },
    ];
  }

  if (mode === 'creative') {
    return [
      {
        title: 'Match Types (Toggle)',
        content: [
          <>
            <strong>Exact:</strong> Creative delivers <strong>only on the selected category</strong>
            <br />
            Example: "Dog &gt; Dog Food" will <strong>not</strong> match "Dog &gt; Dog Food &gt; Dry Dog Food".
          </>,
          <>
            <strong>Broad:</strong> Creative delivers on the{' '}
            <strong>selected category and all child categories.</strong>
            <br />
            Example: "Dog &gt; Dog Food" will also match "Dog &gt; Dog Food &gt; Dry Dog Food", etc.
          </>,
        ],
      },
      {
        title: 'Behavior',
        content: (
          <>
            Category targeting match is limited to given <strong>Creative</strong>. But it will be impacted by Ad Item
            targeting.
            <br />
            If no targeting is set at Ad item, only Creative level targeting will decide where to deliver. If categories
            are set at Ad item and it <strong>match</strong>, all Creatives will also be eligible
          </>
        ),
      },
    ];
  }

  return [];
};

export const getKeywordsTargetingInfoContent = (mode?: 'ad-item' | 'creative') => {
  if (mode === 'ad-item') {
    return [
      {
        title: 'Match Types (toggle)',
        content: [
          <>
            <strong>Exact:</strong> Delivers <strong>only on the exact keyword.</strong>
            <br />
            Very narrow reach; use for highly specific targeting.
          </>,
          <>
            <strong>Phrase:</strong> Delivers when the <strong>phrase matches in user search</strong>, even if other
            words are present.
            <br />
            Example: Targeting "running shoes" matches "best running shoes for men".
          </>,
          <>
            <strong>Broad (Recommended):</strong> Delivers based on <strong>contextual match</strong> between targeting
            and user search terms.
            <br />
            Maximizes reach while staying relevant.
          </>,
        ],
      },
      {
        title: 'Behavior',
        content: (
          <>
            Keyword targeting is applied at the <strong>Ad Item</strong> level. If matched,{' '}
            <strong>all creatives</strong> under the Ad Item qualify for delivery. Same is True for Negative Keywords,
            if matched, <strong>all creatives</strong> under that Ad item will be dropped
          </>
        ),
      },
    ];
  }
  if (mode === 'creative') {
    return [
      {
        title: 'Match Types (toggle)',
        content: [
          <>
            <strong>Exact:</strong> Delivers <strong>only on the exact keyword.</strong>
            <br />
            Very narrow reach; use for highly specific targeting.
          </>,
          <>
            <strong>Phrase:</strong> Delivers when the <strong>phrase matches in user search</strong>, even if other
            words are present.
            <br />
            Example: Targeting "running shoes" matches "best running shoes for men".
          </>,
          <>
            <strong>Broad (Recommended):</strong> Delivers based on <strong>contextual match</strong> between targeting
            and user search terms.
            <br />
            Maximizes reach while staying relevant.
          </>,
        ],
      },
      {
        title: 'Behavior',
        content: (
          <>
            Keyword targeting match is limited to given <strong>Creative</strong>. But it will be impacted by Ad Item
            targeting.
            <br /> If no targeting is set at Ad item, only Creative level targeting will decide where to deliver. If
            keywords are set at Ad item and it <strong>match</strong>, all Creatives will also be eligible
          </>
        ),
      },
    ];
  }
  return [];
};

const mergeBySourceId = (local: PageCategoryWithExact[], server: PageCategoryWithExact[]): PageCategoryWithExact[] => {
  const localMap = keyBy(local, 'sourceId');
  const serverMap = keyBy(server, 'sourceId');

  const mergedMap = mergeWith({}, localMap, serverMap, (_local, server) => server);
  return values(mergedMap);
};

export type AdItemPageCategoryInputRow = {
  category: PageCategory;
  targetingSourceType: TargetingSourceType;
};

export const pageCategoryInputRowToWithExact = (
  row: AdItemPageCategoryInputRow,
  isExact: boolean,
): PageCategoryWithExact => ({
  ...row.category,
  isExact,
  isGenerated: row.targetingSourceType === TargetingSourceType.Auto,
});

export const pageCategoryWithExactToInputRow = (item: PageCategoryWithExact): AdItemPageCategoryInputRow => {
  const { isExact: _e, isGenerated, ...category } = item;
  return {
    category: category as PageCategory,
    targetingSourceType: isGenerated ? TargetingSourceType.Auto : TargetingSourceType.Manual,
  };
};

type TPageCategories = Partial<{
  generatedExactMatches: Maybe<Array<Maybe<ProductItemGroup>>>;
  generatedBroadMatches: Maybe<Array<Maybe<ProductItemGroup>>>;
  selectedExactMatches: Array<PageCategoryWithExact>;
  selectedBroadMatches: Array<PageCategoryWithExact>;
}>;

export const mergePageCategoriesWithAutoGenerated = (options: TPageCategories) => {
  const {
    generatedBroadMatches = [],
    generatedExactMatches = [],
    selectedExactMatches = [],
    selectedBroadMatches = [],
  } = options;
  const exactMatching =
    generatedExactMatches?.map(item => ({
      ...item,
      isExact: true,
      isGenerated: true,
    })) ?? [];
  const broadMatching =
    generatedBroadMatches?.map(item => ({
      ...item,
      isExact: false,
      isGenerated: true,
    })) ?? [];

  const exactCombined = mergeBySourceId(selectedExactMatches, exactMatching as Array<PageCategoryWithExact>);
  const broadCombined = mergeBySourceId(selectedBroadMatches, broadMatching as Array<PageCategoryWithExact>);

  const broadById = keyBy(broadCombined, 'sourceId');
  const exactFiltered = exactCombined.filter(item => {
    const inBroad = broadById[item.sourceId];
    if (!inBroad) return true;
    // Keep if current is from server (isGenerated) and other is not
    if (item.isGenerated && !inBroad.isGenerated) return true;
    // If both are generated or both are not, prefer broad and exclude here
    return false;
  });

  const exactById = keyBy(exactFiltered, 'sourceId');
  const broadFiltered = broadCombined.filter(item => {
    const inExact = exactById[item.sourceId];
    if (!inExact) return true;
    // Already preserved in exactFiltered; skip from broad
    return false;
  });

  return {
    generatedBroadMatches: broadMatching,
    generatedExactMatches: exactMatching,
    broadMatchingMerged: broadFiltered,
    exactMatchingMerged: exactFiltered,
  };
};

export const validateVideoInput = async (
  creativeInput: CreativeInput,
): Promise<{ isValid: boolean; duration?: number }> => {
  if (!creativeInput.contentUrl) {
    return { isValid: true };
  }

  try {
    const mediaService = new MediaService();
    const videoMeta = await mediaService.getVideoMetadataFromUrl(creativeInput.contentUrl);
    const videoDuration = videoMeta?.durationSeconds;
    if (videoDuration == null) {
      console.error('Error validating video: missing duration from URL');
      return { isValid: false };
    }

    // Validate duration
    if (creativeInput.duration && creativeInput.duration > videoDuration) {
      showAlert({
        title: `Duration should not exceed ${videoDuration} seconds`,
        variant: 'danger',
      });
      return { isValid: false, duration: videoDuration };
    }

    // Validate skip time
    if (creativeInput.skipTime) {
      const skipTimeInSeconds = convertSkipTimeToSeconds(creativeInput.skipTime);
      const maxSkipTimeSeconds = 2 * videoDuration;

      if (skipTimeInSeconds > maxSkipTimeSeconds) {
        const formattedMaxSkipTime = secondsToTimeFormat(maxSkipTimeSeconds);
        showAlert({
          title: `Skip Time should not exceed ${formattedMaxSkipTime} (double video duration)`,
          variant: 'danger',
        });
        return { isValid: false, duration: videoDuration };
      }
    }

    return { isValid: true, duration: videoDuration };
  } catch (error) {
    console.error('Error validating video:', error);
    return { isValid: false };
  }
};

export function convertSkipTimeToSeconds(skipTime: any) {
  const parts = skipTime.split(':').map(Number);
  let seconds = 0;

  if (parts.length === 2) {
    seconds = parts[0] * 60 + parts[1];
  } else if (parts.length === 3) {
    seconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
  }

  return seconds;
}
export function secondsToTimeFormat(totalSeconds: any) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  const pad = (num: any) => num.toString().padStart(2, '0');

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  } else {
    return `${pad(minutes)}:${pad(seconds)}`;
  }
}
export const getAdItemDynamicApprovalWarningMessage = (isBidMultiplier = false) => {
  return (
    <div>
      <Typography color={carterColors['text-700']} variant="body-bold">
        Submit for Approval:
      </Typography>
      <Typography color={carterColors['text-700']} variant="body-regular">
        Select to send your {isBidMultiplier ? 'bid multiplier' : 'ad item'} for approval. It will run with current{' '}
        {isBidMultiplier ? 'multiplier' : 'settings'} until it's approved. Once approved, new settings will be applied.
      </Typography>
      {!isBidMultiplier && (
        <>
          <br />
          <Typography color={carterColors['text-700']} variant="body-bold">
            Save as Draft:
          </Typography>
          <Typography color={carterColors['text-700']} variant="body-regular">
            Select to save your Ad item as Draft. You can submit it for approval as you want.
          </Typography>
        </>
      )}
      {!isBidMultiplier && (
        <div className={styles.dynamic_approval_note}>
          <Typography variant="caption-regular">
            <strong>Note: </strong> If budget related field is changed, it can only be saved as Draft and later you can
            submit for approval from Campaign screen
          </Typography>
        </div>
      )}
    </div>
  );
};

export const getPayloadForAdItemEstimates = (
  values: AdItemFormInput,
  timeZone: string,
): AdItemEstimateFilter | undefined => {
  return getAdItemEstimatesPanelState(values, timeZone).payload;
};

export const getAdItemApprovalRules = async (
  payload: GetAdItemApprovalRulesMutationVariables,
  config: { isEditMode: boolean },
): Promise<ApprovalRules> => {
  if (config?.isEditMode) {
    const adItemService = new AdItemService();
    const response = await adItemService.getAdItemApprovalRules(payload);
    if (response?.getAdItemApprovalRules) {
      return response.getAdItemApprovalRules;
    }
  }
  return { isActiveUnderReviewAllowed: false, isDraftAllowed: true, isPopUpNeeded: false };
};
