import React, { useMemo } from 'react';
import { CheckIcon } from 'lucide-react';
import { StatusChip, Typography, carterColors } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { OffsitePerformingCampaignResponse } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { generateMetricStats } from '@/modules/social-campaign-details/helpers/optimization-tab.helper';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { budgetDivideByHundred } from '@/common/social.helper';
import NoChangesPlaceholder from '../../../common/no-changes-placeholder.component';
import styles from '../need-attention-tab.module.scss';

const CampaignRow = ({ campaign }: { campaign: OffsitePerformingCampaignResponse }) => {
  const adItems = campaign.adItems ?? [];

  return (
    <div key={String(campaign?.dspCampaignId ?? '')} className={styles.campaign_info_container}>
      <div className={styles.campaign_container}>
        <StatusChip label="Performing" variant="active" />
        <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={30}>
          {campaign?.dspCampaignName}
        </Typography>
        <div className={styles.campaign_content_container}>
          <div className={styles.campaign_content_wrapper}>
            <Typography variant="body-medium" color={carterColors['text-600']}>
              Objective
            </Typography>
            <Typography variant="body-medium" color={carterColors['text-900']} trimLength={30}>
              {campaign?.dspCampaignObjective ?? '--'}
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
            if (!adItem) return null;
            const ctrStats = generateMetricStats('ctr', Number(adItem.ctr) || 0);
            return (
              <div key={adItem.dspAdItemId} className={styles.ad_item_wrapper}>
                <div className={styles.ad_item_heading}>
                  <Typography variant="body-bold" color={carterColors['text-900']} trimLength={50}>
                    {adItem.dspAdItemName}
                  </Typography>
                  <StatusChip label="Ad Item" variant="completed" />
                </div>
                <div className={styles.ad_item_performance}>
                  <div className={styles.ad_item_option}>
                    <Typography variant="caption-medium" color={carterColors['text-600']}>
                      CTR
                    </Typography>
                    <Typography variant="caption-medium" color={carterColors['text-900']}>
                      <NumericHelper value={adItem.ctr} mode="percentage" config={{ trimTo: 2 }} fallback="0%" />
                    </Typography>
                  </div>
                  <div className={styles.ad_item_option}>
                    <Typography variant="caption-medium" color={carterColors['text-600']}>
                      Spend
                    </Typography>
                    <Typography variant="caption-medium" color={carterColors['text-900']}>
                      <NumericHelper
                        value={budgetDivideByHundred(Number(adItem.spend))}
                        config={{ trimTo: 2 }}
                        fallback="$0"
                      />
                    </Typography>
                  </div>
                  <div className={styles.ad_item_option}>
                    <Typography variant="caption-medium" color={carterColors['text-600']}>
                      CPC
                    </Typography>
                    <Typography variant="caption-medium" color={carterColors['text-900']}>
                      <NumericHelper
                        value={budgetDivideByHundred(Number(adItem.cpc))}
                        config={{ trimTo: 2 }}
                        mode="currency"
                        fallback="$0"
                      />
                    </Typography>
                  </div>
                  <div className={styles.ad_item_option}>
                    <Typography variant="caption-medium" color={carterColors['text-600']}>
                      ROAS
                    </Typography>
                    <Typography variant="caption-medium" color={carterColors['text-900']}>
                      <NumericHelper value={adItem.roas} config={{ trimTo: 2 }} mode="currency" fallback="$0" />
                    </Typography>
                  </div>
                  <StatusChip
                    variant={ctrStats.onTarget ? 'active' : 'deleted'}
                    label={ctrStats.onTarget ? 'On Target' : 'Off Target'}
                    {...(ctrStats.onTarget ? { icon: <CheckIcon /> } : {})}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <NoChangesPlaceholder message="No Ad Item Found" withPadding />
      )}
    </div>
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

  const { data: campaignHierarchy } = useSWR(
    socialCampaignId && selectedChannel
      ? {
          key: 'offsite-performing-campaign-hierarchy',
          socialCampaignId,
          selectedChannel,
        }
      : null,
    async payload => {
      return socialCampaignService.offsitePerformingCampaignHierarchy(
        {
          unifiedCampaignId: payload.socialCampaignId,
          channelCode: payload.selectedChannel,
        },
        { silent: true },
      );
    },
  );

  return (
    <>
      {(campaignHierarchy ?? []).map(
        campaign => campaign && <CampaignRow key={String(campaign?.dspCampaignId ?? '')} campaign={campaign} />,
      )}
    </>
  );
};

export default CampaignAdItemTabComponent;
