import { Chips, Typography } from 'shyftlabs-dsl';
import { AdItem, AdItemType, BidType, BudgetType, Campaign, CreativeSizeType, GoalType, User } from 'types';
import { useRouter } from 'next/router';
import React from 'react';
import { IProgressPanel } from '@/layouts/form-layout/components/progress-panel/progress-panel.component';
import { BOOLEAN_ENUM, DATE_FORMAT } from '@/common/constants';
import { numericHelper, parseFileName, toTitleCase } from '@/common/helpers';
import { AD_PRIORITY_OPTIONS, GOAL_OPTIONS } from '@/common/picker-options';
import { LabelToolTip } from '@/components/tooltip';
import useUser from '@/contexts/user-data/user-data.hook';
import ROUTES from '@/common/routes';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useAccount from '@/contexts/account/account-data.hook';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import { CreativeFormInput } from '../creative/context/creative-form.provider';
import { AdItemFormInput } from '../ad-item/helper/ad-item-form-types';
import { CampaignFormInput } from './campaign-form.type';

const trimText = (text: string = '') => {
  return (
    <Typography trimLength={30} fontWeight="Semibold">
      {text}
    </Typography>
  );
};

const getCampaignArray = (campaign: Campaign, user?: User) => {
  let campaignArr = [];
  if (campaign.name) {
    campaignArr.push({
      label: 'Campaign Name',
      value: trimText(campaign.name),
    });
  }
  if (campaign.advertiserName) {
    campaignArr.push({
      label: 'Advertiser Name',
      value: trimText(campaign.advertiserName),
    });
  }
  if (campaign.owner && campaign.ownerId) {
    campaignArr.push({
      label: 'Owner Name',
      value: `${campaign.owner} ${user?.id === campaign.ownerId ? ' (You)' : ''}`,
    });
  }
  return campaignArr;
};

const getKeywordsArray = (keywords: Array<string>) => keywords.join(', ').replace(/\s*,\s*/g, ', ') ?? '';

const getAdItemsArray = (adItem: AdItem | AdItemFormInput) => {
  let adItemArr = [];
  const { timeZone } = useAccount();

  const perDayBudgetText =
    adItem.budgetType === BudgetType.Daily
      ? `| ${numericHelper(adItem?.perDayBudget as number, { append: '$' })} (per day)`
      : '';
  const totalBudgetText = `| ${numericHelper(adItem.totalBudget as number, {
    append: '$',
    includeZero: true,
    trimTo: 5,
  })} (Total Budget)`;

  adItemArr.push(
    {
      label: 'Ad Item Name',
      value: trimText(adItem?.name ?? ''),
    },
    {
      label: 'Start Date',
      value: adItem.startDate
        ? DateUtils.getFormattedDateTime({
            date: adItem.startDate,
            dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
            timeZone,
          }).finalDate
        : '',
    },
    {
      label: 'End Date',
      value: adItem.endDate
        ? DateUtils.getFormattedDateTime({
            date: adItem.endDate,
            dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
            timeZone,
            roundOff: true,
          }).finalDate
        : '',
    },
    {
      label: 'Ad Type',
      value: adItem.type ? toTitleCase(adItem.type) : '',
    },
    {
      label: 'Page Type',
      value: adItem.pageType ? adItem.pageType?.join(', ') : '',
    },
    {
      label: 'Priority',
      value: adItem.priority ? AD_PRIORITY_OPTIONS[adItem.priority - 1]?.label : '--',
    },
    {
      label: 'Ad Pacing',
      value: adItem.pacingWeight,
    },
    {
      label: 'Custom ID',
      value: adItem.customId,
    },
    {
      label: 'Frequency Capping',
      value: adItem.isFreqCapEnabled ? `${BOOLEAN_ENUM.YES}, ${adItem.freqCapPerUser} per user` : BOOLEAN_ENUM.NO,
    },
    {
      label: 'Conquest Ad item ?',
      value: adItem.isConquest ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO,
    },
    {
      label: 'Budget',
      value:
        adItem.budgetType && (adItem.totalBudget || adItem.perDayBudget)
          ? `${toTitleCase(adItem.budgetType as string)} ${perDayBudgetText} ${totalBudgetText}`
          : '',
    },
    {
      label: 'Bidding Strategy',
      value: adItem.goalType ? GOAL_OPTIONS[adItem.goalType as GoalType].label : '',
    },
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
      value: adItem?.goalTarget
        ? numericHelper(adItem?.goalTarget as number, {
            append: '$',
            trimTo: 5,
            includeZero: true,
            shorten: true,
          })
        : '',
    },
    {
      label: 'Daily Spend Target',
      value:
        adItem.dailyUpperLimitFlag && adItem.dailyUpperLimitAmount
          ? numericHelper(adItem?.dailyUpperLimitAmount as number, { append: '$', shorten: true })
          : '',
    },
    {
      label: `Keyword Match ${adItem.keywordType ? `(${toTitleCase(adItem.keywordType)})` : ''}`,
      value: getKeywordsArray(
        'keywords' in adItem
          ? ((adItem.keywords ?? []) as Array<string>)
          : 'keywordsInput' in adItem
          ? ((adItem.keywordsInput?.map(item => item.value) ?? []) as Array<string>)
          : [],
      ),
    },
    {
      label: `Negative Keyword Match ${adItem.excludeKeywordType ? `(${toTitleCase(adItem.excludeKeywordType)})` : ''}`,
      value: getKeywordsArray(
        'excludedKeywords' in adItem
          ? ((adItem.excludedKeywords ?? []) as Array<string>)
          : 'excludedKeywordsInput' in adItem
          ? ((adItem.excludedKeywordsInput?.map(item => item.value) ?? []) as Array<string>)
          : [],
      ),
    },
  );

  return adItemArr;
};

const getCreativeArray = (creative: CreativeFormInput) => {
  if (creative.sizeType === AdItemType.Video) {
    return [
      {
        label: 'Video File',
        value: creative.contentUrl ? (
          <LabelToolTip
            label={parseFileName(creative.contentUrl as string)}
            urlTarget="_blank"
            url={creative.contentUrl as string}
          />
        ) : (
          '--'
        ),
      },
      {
        label: 'Duration',
        value: `${creative.duration ?? 0} seconds`,
      },
      {
        label: 'Subtitle URL',
        value: creative.subtitleUrl ? (
          <LabelToolTip
            label={parseFileName(creative.subtitleUrl as string)}
            urlTarget="_blank"
            url={creative.subtitleUrl as string}
          />
        ) : (
          '--'
        ),
      },
      {
        label: 'Muted ?',
        value: creative.muted ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO,
      },
      {
        label: 'Skip-Ad Allowed ?',
        value: creative.skipAllowed ? `${BOOLEAN_ENUM.YES}, ${creative.skipTime ?? 0} seconds` : BOOLEAN_ENUM.NO,
      },
      {
        label: 'Click-through URL',
        value: trimText(creative.clickThroughUrl ?? ''),
      },
      {
        label: 'Alternate Text',
        value: trimText(creative.alternateText ?? ''),
      },
    ];
  }
  if (creative.sizeType === AdItemType.Product) {
    return [
      {
        label: 'Alternate Text',
        value: trimText(creative.alternateText ?? '--'),
      },
    ];
  }
  if (creative.sizeType === AdItemType.Display) {
    return [
      {
        label: 'Ad Size',
        value: trimText(creative.adSize ?? ''),
      },
      {
        label: 'Click-through URL',
        value: trimText(creative.clickThroughUrl ?? ''),
      },
      {
        label: 'Alternate Text',
        value: trimText(creative.alternateText ?? ''),
      },
      {
        label: 'Impression Tracker',
        value: trimText(creative.impressionUrl ?? ''),
      },
      {
        label: 'Clicks Tracker',
        value: trimText(creative.clickUrl ?? ''),
      },
      {
        label: 'Conversion Tracker',
        value: trimText(creative.conversionUrl ?? ''),
      },
    ];
  }
  if ([AdItemType.NativeDynamic, AdItemType.NativeFixed].includes(creative.sizeType as AdItemType)) {
    const baseArr: Array<{ label: string; value: React.ReactNode }> = [
      {
        label: 'Template Name',
        value: trimText(creative.templateName ?? '--'),
      },
      {
        label: 'Alternate Text',
        value: trimText(creative.alternateText ?? ''),
      },
    ];
    if (creative.sizeType === AdItemType.NativeDynamic) {
      baseArr.push({
        label: 'Click-through URL',
        value: trimText(creative.clickThroughUrl ?? ''),
      });
    }
    if (creative.sizeType === AdItemType.NativeFixed) {
      baseArr.push({
        label: 'Products Required',
        value: creative.productsRequired ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO,
      });
    }
    return baseArr;
  }
  return [];
};

export const getCampaignProgressArray = (options: { campaign: CampaignFormInput }): IProgressPanel => {
  const { campaign } = options;
  const dataArr = [];
  if (campaign) {
    dataArr.push({
      title: 'Campaign Details',
      data: [
        {
          label: 'Campaign Name',
          value: trimText(campaign.name),
        },
        {
          label: 'Advertiser Name',
          value: trimText(campaign.advertiserName),
        },
        {
          label: 'Owner Name',
          value: `${campaign.ownerName}`,
        },
      ],
    });
  }
  return { title: 'Campaign Summary', data: dataArr };
};

export const getAdItemProgressArray = (options: { campaign?: Campaign; adItem?: AdItemFormInput }): IProgressPanel => {
  const { campaign, adItem } = options;
  const { user } = useUser();
  const { enableDemographicTargeting, enableKeyValuesTargeting } = useFeatureFlag();
  const dataArr = [];
  if (campaign) {
    const campaignArr = getCampaignArray(campaign, user);
    if (campaignArr.length) {
      dataArr.push({
        title: 'Campaign Details',
        data: campaignArr,
      });
    }
  }
  if (adItem) {
    let adItemArr: Array<{ label: string; value: React.ReactNode }> = getAdItemsArray(adItem);
    adItemArr.splice(4, 0, {
      label: 'Platform',
      value: adItem.platformIds ? adItem.platformIds?.map(item => item.label).join(', ') : '',
    });
    adItemArr.splice(7, 0, {
      label: 'Ad Size',
      value: adItem.adSize ? adItem.adSize.map(item => item.label)?.join(', ') : '',
    });

    adItemArr.splice(12, 0, {
      label: 'Ad Slots',
      value: adItem.adSlotIds?.map(item => trimText(item?.name ?? '')) ?? '',
    });

    adItemArr.splice(13, 0, {
      label: 'Placements',
      value: adItem.placementIds?.map(item => trimText(item?.name ?? '')) ?? '',
    });

    adItemArr.splice(16, 0, {
      label: 'Page Category',
      value: adItem.pageCategoriesInput?.map(item => item.category.name).join(', ') ?? '',
    });

    adItemArr.splice(17, 0, {
      label: 'Page Category Exact',
      value: adItem.pageCategoriesExactInput?.map(item => item.category.name).join(', ') ?? '',
    });

    if (enableDemographicTargeting) {
      adItemArr.splice(18, 0, {
        label: 'Geo location',
        value:
          Number(adItem.demographics?.length) > 0 ? (
            <Chips
              style={{ margin: '4px 0' }}
              options={adItem.demographics ?? []}
              getLabel={item => `${item.city}, ${item.state}, ${item.country}`}
            />
          ) : (
            ''
          ),
      });
    }

    if (enableKeyValuesTargeting) {
      adItemArr.push({
        label: `Audience Cohort`,
        value: adItem.cohortList?.map(item => item.name).join(', ') ?? '',
      });
    }

    adItemArr = adItemArr.filter(item => item.value);

    if (adItemArr.length) {
      dataArr.push({
        title: 'Ad Item Details',
        data: adItemArr,
      });
    }
  }
  return { title: 'Campaign Summary', data: dataArr };
};

export const getCreativeProgressArray = (options: {
  campaign?: Campaign;
  adItem?: AdItem;
  creative?: CreativeFormInput;
}): IProgressPanel => {
  const { campaign, adItem, creative } = options;
  const { enableCompanionAds } = useConfigs();
  const { enableCreativeTargeting, enableDemographicTargeting, enableKeyValuesTargeting } = useFeatureFlag();
  const { user } = useUser();
  const { timeZone } = useAccount();

  const dataArr = [];
  if (campaign) {
    const campaignArr = getCampaignArray(campaign, user);
    if (campaignArr.length) {
      dataArr.push({
        title: 'Campaign Details',
        data: campaignArr,
      });
    }
  }
  if (adItem) {
    let baseArray: Array<{ label: string; value: React.ReactNode }> = getAdItemsArray(adItem);

    baseArray.splice(4, 0, {
      label: 'Platform',
      value: adItem.platformsMapping ? adItem.platformsMapping.map(item => item.name).join(', ') : '',
    });

    baseArray.splice(7, 0, {
      label: 'Ad Size',
      value: adItem.adSize ? adItem.adSize?.join(', ') : '',
    });

    baseArray.splice(12, 0, {
      label: 'Ad Slots',
      value: adItem.adSlotsMapping?.map(item => trimText(item?.name ?? '')) ?? '',
    });

    baseArray.splice(13, 0, {
      label: 'Placements',
      value: adItem.placementsMapping?.map(item => trimText(item?.name ?? '')) ?? '',
    });

    baseArray.splice(16, 0, {
      label: 'Page Category',
      value:
        adItem.pageCategoryMapping
          ?.filter(item => !item.isPageCategoryExact)
          .map(item => item.name)
          .join(', ') ?? '',
    });

    baseArray.splice(17, 0, {
      label: 'Page Category Exact',
      value:
        adItem.pageCategoryMapping
          ?.filter(item => item.isPageCategoryExact)
          .map(item => item.name)
          .join(', ') ?? '',
    });

    if (enableDemographicTargeting) {
      baseArray.splice(18, 0, {
        label: 'Geo location',
        value:
          Number(adItem.demographics?.length) > 0 ? (
            <Chips
              style={{ margin: '4px 0' }}
              options={adItem.demographics ?? []}
              getLabel={item => `${item?.city}, ${item?.state}, ${item?.country}`}
            />
          ) : (
            ''
          ),
      });
    }

    if (enableKeyValuesTargeting) {
      baseArray.push({
        label: 'Audience Cohort',
        value: adItem.cohortMapping?.map(item => item.name).join(', ') ?? '',
      });
    }

    baseArray = baseArray.filter(item => item.value);

    if (baseArray.length) {
      dataArr.push({
        title: 'Ad Item Details',
        data: baseArray,
      });
    }
  }
  if (creative) {
    const baseArr = [
      {
        label: 'Name',
        value: trimText(creative.name),
      },
      {
        label: 'Advertiser Name',
        value: trimText(adItem?.advertiserName ?? ''),
      },
      {
        label: 'Start Date',
        value: creative.startDate
          ? DateUtils.getFormattedDateTime({
              date: creative.startDate,
              dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
              timeZone,
            }).finalDate
          : '',
      },
      {
        label: 'End Date',
        value: creative.endDate
          ? DateUtils.getFormattedDateTime({
              date: creative.endDate,
              dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
              timeZone,
              roundOff: true,
            }).finalDate
          : '',
      },
      {
        label: 'Creative Type',
        value: toTitleCase(creative.sizeType) ?? '--',
      },
      ...getCreativeArray(creative),
    ];
    baseArr.concat(getCreativeArray(creative));
    if (creative.companionAd && enableCompanionAds && creative.sizeType === CreativeSizeType.Video) {
      baseArr.push(
        {
          label: 'Companion Ad',
          value: creative.companionAd ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO,
        },
        {
          label: 'Companion Ad Type',
          value: toTitleCase(creative.companionAdType ?? ''),
        },
        ...getCreativeArray({
          ...creative.companionMetadata,
          productsRequired: creative.productsRequired,
          sizeType: creative.companionAdType,
        }),
      );
    }
    baseArr.push({
      label: 'Linked Products',
      value: creative.productIdList ? creative.productIdList.map(item => item.name).join(', ') : '--',
    });
    if (enableCreativeTargeting) {
      baseArr.push({
        label: 'Page Category',
        value: creative.pageCategoriesInput?.map(item => item.category.name).join(', ') ?? '',
      });
      baseArr.push({
        label: 'Page Category Exact',
        value: creative.pageCategoriesExactInput?.map(item => item.category.name).join(', ') ?? '',
      });
      baseArr.push(
        {
          label: `Keyword Match ${creative.keywordType ? `(${toTitleCase(creative.keywordType)})` : ''}`,
          value:
            creative.keywordsInput
              ?.map(item => item.value)
              .join(', ')
              .replace(/\s*,\s*/g, ', ') ?? '',
        },
        {
          label: `Negative Keyword Match ${
            creative.excludeKeywordType ? `(${toTitleCase(creative.excludeKeywordType)})` : ''
          }`,
          value: creative.excludedKeywordsInput.map(item => item.value)?.join(', ') ?? '',
        },
      );
    }
    dataArr.push({
      title: 'Creative Details',
      data: baseArr,
    });
  }
  return { title: 'Campaign Summary', data: dataArr };
};

export const useCampaignFormQueryHelper = () => {
  const { query, replace } = useRouter();
  const campaignId = query.campaignId as string;
  const adItemId = query.adItemId as string;
  const creativeId = query.creativeId as string;
  const activeStep = Number(query.step ?? 0);

  const handleCampaignRoute = ({ mode, nextId }: { mode: 'save' | 'save-exit' | 'exit' | 'back'; nextId?: string }) => {
    if (mode === 'exit' || mode === 'back' || mode === 'save-exit') {
      const nextRoute = nextId || campaignId ? `${ROUTES.CAMPAIGN.BASE}/${nextId || campaignId}` : ROUTES.CAMPAIGN.BASE;
      replace(nextRoute);
    }
    if (mode === 'save') {
      replace({
        pathname: ROUTES.CAMPAIGN.ADD,
        query: {
          campaignId: nextId,
          step: 1,
        },
      });
    }
  };

  const handleAdItemRoute = ({
    mode,
    formType,
    nextAdItemId,
  }: {
    mode: 'save' | 'save-exit' | 'exit' | 'back';
    formType: 'campaign' | 'ad-item';
    nextAdItemId?: string;
  }) => {
    if (formType === 'ad-item') {
      if (mode === 'exit' || mode === 'back') {
        const routePath = adItemId ? `${ROUTES.AD_ITEM.BASE}/${adItemId}` : `${ROUTES.CAMPAIGN.BASE}/${campaignId}`;
        replace(routePath);
      }
      if (mode === 'save-exit') {
        replace(`${ROUTES.AD_ITEM.BASE}/${nextAdItemId}`);
      }
      if (mode === 'save') {
        replace({
          pathname: ROUTES.AD_ITEM.ADD,
          query: {
            campaignId,
            adItemId: nextAdItemId,
            step: 1,
          },
        });
      }
    }

    if (formType === 'campaign') {
      if (mode === 'exit') {
        const routePath = adItemId ? `${ROUTES.AD_ITEM.BASE}/${adItemId}` : `${ROUTES.CAMPAIGN.BASE}/${campaignId}`;
        replace(routePath);
      }
      if (mode === 'save-exit') {
        replace(`${ROUTES.AD_ITEM.BASE}/${nextAdItemId}`);
      }
      if (mode === 'back') {
        replace({
          pathname: ROUTES.CAMPAIGN.ADD,
          query: {
            campaignId,
            adItemId,
            step: 0,
          },
        });
      }
      if (mode === 'save') {
        replace({
          pathname: ROUTES.CAMPAIGN.ADD,
          query: {
            campaignId,
            adItemId: nextAdItemId,
            step: 2,
          },
        });
      }
    }
  };

  const handleCreativeRoute = ({
    mode,
    formType,
  }: {
    mode: 'save' | 'exit' | 'back';
    formType: 'campaign' | 'ad-item';
  }) => {
    if (mode === 'save' || mode === 'exit') {
      replace(`${ROUTES.AD_ITEM.BASE}/${adItemId}`);
    } else {
      replace({
        pathname: formType === 'campaign' ? ROUTES.CAMPAIGN.ADD : ROUTES.AD_ITEM.ADD,
        query: {
          campaignId,
          adItemId,
          step: activeStep - 1,
        },
      });
    }
  };

  return {
    campaignId,
    adItemId,
    creativeId,
    activeStep,
    handleCampaignRoute,
    handleAdItemRoute,
    handleCreativeRoute,
  };
};
