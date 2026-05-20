import React, { useMemo } from 'react';
import { CheckIcon } from 'lucide-react';
import { CarterAccordion, StatusChip, Typography, carterColors } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { OffsiteAdItem, OffsiteCampaign } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import {
  generateAllMetrics,
  offsiteRowToMetricInput,
} from '@/modules/social-campaign-details/helpers/optimization-tab.helper';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import styles from '../../../../styles/optimization-tab.module.scss';

const trendLabel = (pct: number) => (pct === 0 ? '0%' : `${pct > 0 ? '+' : ''}${pct.toFixed(0)}%`);

const CampaignRow = ({
  campaign,
  filters,
  defaultOpen = false,
}: {
  campaign: OffsiteCampaign;
  filters: { pageNo: any; pageSize: any; sortType: any; sortBy: any };
  defaultOpen?: boolean;
}) => {
  const adItemSocialService = useMemo(() => new UnifiedAdItemService(), []);
  const campaignMetrics = generateAllMetrics(offsiteRowToMetricInput(campaign));
  const ctrM = campaignMetrics.ctr;

  const { data: adItemData } = useSWR(
    campaign.id
      ? {
          key: 'offsite-ad-items',
          campaignId: campaign.id,
          sort: `${filters.sortType}${filters.sortBy}`,
          pageNo: filters.pageNo,
          pageSize: filters.pageSize,
        }
      : null,
    async payload => {
      return adItemSocialService.getOffsiteAdItems(
        {
          page: Number(filters.pageNo) || 1,
          pageSize: Number(filters.pageSize) || 100,
          sort: `${filters.sortType}${filters.sortBy}`,
          filters: {
            campaignLinkId: Number(payload.campaignId),
          },
        },
        { silent: true },
      );
    },
  );

  const adItems = (adItemData?.content || []) as OffsiteAdItem[];

  const accordionTitle = (
    <div className={styles.campaign_accordion_header}>
      <div className={styles.campaign_header_left}>
        <StatusChip label="Performing" variant="active" />
        <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={40}>
          {campaign?.name}
        </Typography>
      </div>
      <div className={styles.campaign_header_right}>
        <div className={styles.campaign_metric_item}>
          <Typography variant="caption-medium" color={carterColors['text-600']}>
            CTR
          </Typography>
          <Typography variant="caption-medium" color={carterColors['text-900']}>
            <NumericHelper value={ctrM.currentValue} config={{ trimTo: 2 }} mode="percentage" fallback="0%" />
          </Typography>
        </div>
        <div className={styles.campaign_metric_item}>
          <Typography
            variant="caption-medium"
            color={ctrM.onTarget ? carterColors['green-500'] : carterColors['red-500']}
          >
            {trendLabel(ctrM.trend)} vs target
          </Typography>
        </div>
      </div>
    </div>
  );

  return (
    <CarterAccordion
      variant="secondary"
      defaultOpen={defaultOpen}
      title={accordionTitle}
      contentPadding="0px"
      themeProps={{
        container: { className: styles.campaigns_accordion_container },
      }}
    >
      <div className={styles.campaign_accordion_body}>
        <div className={styles.campaign_info_container}>
          <div className={styles.campaign_container}>
            <div className={styles.campaign_content_container}>
              <div className={styles.campaign_content_wrapper}>
                <Typography variant="body-medium" color={carterColors['text-600']}>
                  Objective
                </Typography>
                <Typography variant="body-medium" color={carterColors['text-900']}>
                  {campaign?.objective?.currentValue ?? '--'}
                </Typography>
              </div>
              <div className={styles.campaign_content_wrapper}>
                <Typography variant="body-medium" color={carterColors['text-600']}>
                  CTR
                </Typography>
                <Typography variant="body-medium" color={carterColors['text-900']}>
                  <NumericHelper value={ctrM.currentValue} config={{ trimTo: 2 }} mode="percentage" fallback="0%" />
                </Typography>
              </div>
              <div className={styles.campaign_content_wrapper}>
                <Typography
                  variant="body-medium"
                  color={ctrM.onTarget ? carterColors['green-500'] : carterColors['red-500']}
                >
                  {trendLabel(ctrM.trend)} vs target
                </Typography>
              </div>
              <div className={styles.campaign_content_wrapper}>
                <Typography variant="body-medium" color={carterColors['text-600']}>
                  Day flagged
                </Typography>
                <Typography variant="body-medium" color={carterColors['text-900']}>
                  0
                </Typography>
              </div>
            </div>
          </div>
          {adItems.length > 0 ? (
            <div className={styles.ad_item_container}>
              {adItems.map(adItem => {
                const itemMetrics = generateAllMetrics(offsiteRowToMetricInput(adItem));
                const iCtr = itemMetrics.ctr;
                const iRoas = itemMetrics.roas;
                const iCpc = itemMetrics.cpc;
                return (
                  <div key={adItem.id} className={styles.ad_item_wrapper}>
                    <div className={styles.ad_item_heading}>
                      <Typography variant="body-bold" color={carterColors['text-900']} trimLength={50}>
                        {adItem.name}
                      </Typography>
                      <StatusChip label="Ad Item" variant="completed" />
                    </div>
                    <div className={styles.ad_item_performance}>
                      <div className={styles.ad_item_option}>
                        <Typography variant="caption-medium" color={carterColors['text-600']}>
                          CTR
                        </Typography>
                        <Typography variant="caption-medium" color={carterColors['text-900']}>
                          <NumericHelper value={iCtr.currentValue} mode="percentage" config={{ trimTo: 2 }} fallback="0%" />
                        </Typography>
                      </div>
                      <div className={styles.ad_item_option}>
                        <Typography variant="caption-medium" color={carterColors['text-600']}>
                          Spend
                        </Typography>
                        <Typography variant="caption-medium" color={carterColors['text-900']}>
                          <NumericHelper value={adItem.spend} config={{ trimTo: 2 }} fallback="$0" />
                        </Typography>
                      </div>
                      <div className={styles.ad_item_option}>
                        <Typography variant="caption-medium" color={carterColors['text-600']}>
                          CPC
                        </Typography>
                        <Typography variant="caption-medium" color={carterColors['text-900']}>
                          <NumericHelper value={iCpc.currentValue} config={{ trimTo: 2 }} mode="currency" fallback="$0" />
                        </Typography>
                      </div>
                      <div className={styles.ad_item_option}>
                        <Typography variant="caption-medium" color={carterColors['text-600']}>
                          ROAS
                        </Typography>
                        <Typography variant="caption-medium" color={carterColors['text-900']}>
                          <NumericHelper value={iRoas.currentValue} config={{ trimTo: 2 }} mode="currency" fallback="$0" />
                        </Typography>
                      </div>
                      <StatusChip
                        variant={iCtr.onTarget ? 'active' : 'deleted'}
                        label={iCtr.onTarget ? 'On Target' : 'Off Target'}
                        {...(iCtr.onTarget ? { icon: <CheckIcon /> } : {})}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={styles.no_data}>
              <Typography>No Ad Item Found</Typography>
            </div>
          )}
        </div>
      </div>
    </CarterAccordion>
  );
};

const CampaignAdItemTabComponent = ({
  socialCampaignId,
  selectedChannel,
}: {
  socialCampaignId: string;
  selectedChannel: string;
}) => {
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);

  const { getQueriesForAPI } = useQueryHelper();
  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'adTypeId' },
    { key: 'channelId' },
    { key: 'statusId' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'dspChannel' },
  ] as const);

  const { data: offsiteCampaigns } = useSWR(
    socialCampaignId
      ? {
          key: 'offsite-campaigns',
          socialCampaignId,
          filters: {
            channelId: selectedChannel,
          },
          sort: `${filters.sortType}${filters.sortBy}`,
          pageNo: filters.pageNo,
          pageSize: filters.pageSize,
        }
      : null,
    async payload => {
      const apiFilters: any = {};

      if (payload.filters.channelId) {
        apiFilters.channels = [payload.filters.channelId];
      }

      return socialCampaignService.getOffsiteCampaigns(
        {
          campaignId: Number(payload.socialCampaignId),
          page: Number(filters.pageNo) || 1,
          pageSize: Number(filters.pageSize) || 100,
          filters: Object.keys(apiFilters).length > 0 ? apiFilters : undefined,
          sort: `${filters.sortType}${filters.sortBy}`,
        },
        { silent: true },
      );
    },
  );

  return (
    <>
      {offsiteCampaigns?.totalCount > 0 &&
        (offsiteCampaigns?.content || [])
          .filter((c): c is OffsiteCampaign => c != null)
          .map((campaign, index) => (
            <CampaignRow
              key={String(campaign?.id ?? '')}
              campaign={campaign}
              filters={filters}
              defaultOpen={index === 0}
            />
          ))}
    </>
  );
};

export default CampaignAdItemTabComponent;
