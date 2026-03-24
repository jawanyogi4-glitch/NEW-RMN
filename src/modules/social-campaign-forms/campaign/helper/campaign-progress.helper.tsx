import { Chips, Typography } from 'shyftlabs-dsl';
import { UnifiedAdItem, UnifiedCampaign, UnifiedCampaignInput, UnifiedCreativeInput } from 'types';
import { useRouter } from 'next/router';
import React from 'react';
import { IProgressPanel } from '@/layouts/form-layout/components/progress-panel/progress-panel.component';
import ROUTES from '@/common/routes';
import { numericHelper } from '@/common/helpers';
import useDateParser from '@/common/hooks/data-parser.hook';
import { DATE_FORMAT } from '@/common/constants';
import { budgetDivideByHundred } from '@/common/social.helper';
import { UnifiedAdItemFormInput } from '../../ad-item/helper/social-ad-item-form-types';

const trimText = (text: string = '') => {
  return (
    <Typography trimLength={30} fontWeight="Semibold">
      {text}
    </Typography>
  );
};

const getCampaignArray = (campaign: UnifiedCampaign) => {
  let campaignArr = [];
  if (campaign.name) {
    campaignArr.push(
      {
        label: 'Campaign Name',
        value: trimText(campaign.name),
      },

      {
        label: 'Total Budget Amount',
        value: campaign?.totalBudget
          ? numericHelper(budgetDivideByHundred(campaign?.totalBudget), {
              append: '$',
              trimTo: 5,
              includeZero: true,
              shorten: true,
            })
          : '',
      },
    );
  }

  return campaignArr;
};

const getAdItemsArray = (adItem: UnifiedAdItemFormInput) => {
  let adItemArr = [];
  const { getParsedDate } = useDateParser();

  adItemArr.push(
    {
      label: 'Ad Item Name',
      value: trimText(adItem?.name ?? ''),
    },
    {
      label: 'Start Date',
      value: adItem.startDate ? getParsedDate(adItem.startDate, DATE_FORMAT.MMM_DD_YYYY_HH_MM) : '',
    },
    {
      label: 'End Date',
      value: adItem.endDate ? getParsedDate(adItem.endDate, DATE_FORMAT.MMM_DD_YYYY_HH_MM) : '',
    },
  );

  return adItemArr;
};

const getCreativeArray = (creative: UnifiedCreativeInput) => {
  let creativeArr = [];
  if (creative) {
    creativeArr.push(
      {
        label: 'Creative Name',
        value: trimText(creative?.name ?? ''),
      },
      {
        label: 'Call To Action',
        value: creative?.callToAction ?? '',
      },
    );
  }
  return creativeArr;
};

export const getCampaignProgressArray = (options: { campaign: UnifiedCampaignInput }): IProgressPanel => {
  const { campaign } = options;
  const dataArr = [];
  if (campaign) {
    dataArr.push({
      title: 'Campaign Details',
      data: [
        {
          label: 'Campaign Name',
          value: trimText(campaign?.name || ''),
        },
        {
          label: 'Media Plan ID',
          value: trimText(campaign?.mediaPlanId || ''),
        },
        {
          label: 'Objective',
          value: `${campaign?.objective}`,
        },
      ],
    });
  }
  return { title: 'Campaign Summary', data: dataArr };
};

export const getAdItemProgressArray = (options: {
  campaign?: UnifiedCampaignInput;
  adItem?: UnifiedAdItemFormInput;
}): IProgressPanel => {
  const { campaign, adItem } = options;
  // const { user } = useUser();
  const dataArr = [];
  if (campaign) {
    const campaignArr = getCampaignArray(campaign as UnifiedCampaign);
    if (campaignArr.length) {
      dataArr.push({
        title: 'Campaign Details',
        data: campaignArr,
      });
    }
  }
  if (adItem) {
    let adItemArr: Array<{ label: string; value: React.ReactNode }> = getAdItemsArray(adItem);

    adItemArr.splice(18, 0, {
      label: 'Geo location',
      value:
        Number(adItem?.geographies?.length) > 0 ? (
          <Chips style={{ margin: '4px 0' }} options={adItem.geographies ?? []} getLabel={(item: any) => item} />
        ) : (
          ''
        ),
    });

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
  campaign?: UnifiedCampaign;
  adItem?: UnifiedAdItem;
  creative?: UnifiedCreativeInput;
}): IProgressPanel => {
  const { campaign, adItem, creative } = options;

  const dataArr = [];
  if (campaign) {
    const campaignArr = getCampaignArray(campaign);
    if (campaignArr.length) {
      dataArr.push({
        title: 'Campaign Details',
        data: campaignArr,
      });
    }
  }
  if (adItem) {
    let adItemArr: Array<{ label: string; value: React.ReactNode }> = getAdItemsArray(adItem as UnifiedAdItemFormInput);

    adItemArr.splice(16, 0, {
      label: 'Genders',
      value:
        Number(adItem.genders?.length) > 0 ? (
          <Chips style={{ margin: '4px 0' }} options={adItem.genders ?? []} getLabel={(item: any) => `${item}`} />
        ) : (
          ''
        ),
    });

    adItemArr = adItemArr.filter(item => item.value);

    if (adItemArr.length) {
      dataArr.push({
        title: 'Ad Item Details',
        data: adItemArr,
      });
    }
  }
  if (creative) {
    const baseArr = [
      {
        label: 'Name',
        value: trimText(creative?.name || ''),
      },

      ...getCreativeArray(creative),
    ];
    baseArr.concat(getCreativeArray(creative));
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
      const nextRoute =
        nextId || campaignId
          ? `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${nextId || campaignId}`
          : ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE;
      replace(nextRoute);
    }
    if (mode === 'save') {
      replace({
        pathname: ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_CREATE,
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
        const routePath = adItemId
          ? `${ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_BASE}/${adItemId}`
          : `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${campaignId}`;
        replace(routePath);
      }
      if (mode === 'save-exit') {
        replace(`${ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_BASE}/${nextAdItemId}`);
      }
      if (mode === 'save') {
        replace({
          pathname: ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_CREATE,
          query: {
            campaignId,
            adItemId: nextAdItemId,
            step: 2,
          },
        });
      }
    }

    if (formType === 'campaign') {
      if (mode === 'exit') {
        const routePath = adItemId
          ? `${ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_BASE}/${adItemId}`
          : `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${campaignId}`;
        replace(routePath);
      }
      if (mode === 'save-exit') {
        replace(`${ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_BASE}/${nextAdItemId}`);
      }
      if (mode === 'back') {
        replace({
          pathname: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_CREATE,
          query: {
            campaignId,
            adItemId,
            step: 0,
          },
        });
      }
      if (mode === 'save') {
        replace({
          pathname: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_CREATE,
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
