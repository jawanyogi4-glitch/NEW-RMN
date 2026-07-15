import React, { useMemo, useState } from 'react';
import { Button, CarterAccordion, carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { OffsiteAlertsResponse, RecommendationEntry } from 'types';
import { CheckCircle2Icon, ChevronDownIcon } from '@/lib/icons';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { toTitleCase } from '@/common/helpers';
import NoChangesPlaceholder from '../../../common/no-changes-placeholder.component';
import styles from '../need-attention-tab.module.scss';

const NO_RECOMMENDATIONS_MSG = 'No New Recommendations. Your campaigns are performing optimally.';

const getApplyButtonProps = (applyStatus: string | null) => {
  if (!applyStatus) return { label: 'Apply', icon: undefined, className: undefined };
  const isFailed = applyStatus.includes('FAILED');
  return {
    label: toTitleCase(applyStatus),
    icon: isFailed ? undefined : <CheckCircle2Icon size={14} />,
    className: isFailed ? styles.apply_failed_button : styles.apply_success_button,
  };
};

const AccordionTitle = ({
  rec,
  onApply,
  isApplying,
  applyStatus,
}: {
  rec: RecommendationEntry;
  onApply: (id: string) => void;
  isApplying: boolean;
  applyStatus: string | null;
}) => {
  const buttonProps = getApplyButtonProps(applyStatus);
  return (
    <div className={styles.need_attention_accordion_header}>
      <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={40}>
        {rec.actionLabel}
      </Typography>
      <div className={styles.need_attention_header_tag_wrapper}>
        <StatusChip label={rec.priority ?? ''} variant={(rec.priority?.toLowerCase() as any) ?? 'active'} />
        <StatusChip
          label={rec.riskLevel ?? ''}
          variant={(rec.riskLevel?.split(' ')[0].toLowerCase() as any) ?? 'active'}
        />
        {rec.upliftLabel && <StatusChip label={rec.upliftLabel} variant="active" />}
        {rec.executionType === 'AUTO' && (
          <Button
            {...buttonProps}
            size="small"
            variant="primary"
            iconPosition="left"
            disabled={isApplying}
            onClick={e => {
              e.stopPropagation();
              if (rec.id && !applyStatus) onApply(rec.id);
            }}
          />
        )}
      </div>
    </div>
  );
};

const NeedAttentionCampaignRow = ({
  campaign,
  onApply,
  applyingId,
  applyStatus,
}: {
  campaign: OffsiteAlertsResponse;
  onApply: (id: string) => void;
  applyingId: string | null;
  applyStatus: string | null;
}) => (
  <div className={styles.need_attention_wrapper}>
    <div className={styles.left_container}>
      <StatusChip label="Need Attention" variant="denied" />
      <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={30}>
        {campaign.dspCampaignName}
      </Typography>
      <div className={styles.campaign_content_container}>
        <div className={styles.campaign_content_wrapper}>
          <Typography variant="body-medium" color={carterColors['text-600']}>
            Objective
          </Typography>
          <Typography variant="body-medium" color={carterColors['text-900']} trimLength={30}>
            {campaign.dspCampaignObjective}
          </Typography>
        </div>
      </div>
    </div>
    <div className={styles.right_container}>
      {campaign.adItems && campaign.adItems.length > 0 ? (
        campaign.adItems.map(adItemData => (
          <div className={styles.content_container} key={adItemData?.dspAdItemId}>
            <div className={styles.title_wrapper}>
              <div className={styles.title_container}>
                <Typography variant="body-bold" color={carterColors['text-900']} trimLength={50}>
                  {adItemData?.dspAdItemName}
                </Typography>
                <StatusChip label="Ad Item" variant="completed" />
              </div>
              <div className={styles.title_content_container}>
                <div className={styles.title_content_option}>
                  <Typography variant="caption-medium" color={carterColors['text-600']}>
                    Spend
                  </Typography>
                  <Typography variant="caption-medium" color={carterColors['text-900']}>
                    <NumericHelper value={adItemData?.spend} config={{ trimTo: 2 }} fallback="$0" />
                  </Typography>
                </div>
                <div className={styles.title_content_option}>
                  <Typography variant="caption-medium" color={carterColors['text-600']}>
                    CPC
                  </Typography>
                  <Typography variant="caption-medium" color={carterColors['text-900']}>
                    <NumericHelper value={adItemData?.cpc} config={{ trimTo: 2 }} mode="currency" fallback="$0" />
                  </Typography>
                </div>
              </div>
            </div>
            <div className={styles.content_body_wrapper}>
              {adItemData?.alertItems && adItemData.alertItems.length > 0 ? (
                adItemData.alertItems.map(alert => (
                  <div className={styles.content_alert_wrapper} key={alert?.id}>
                    <div className={styles.content_alert_container}>
                      <Typography variant="body-medium" color={carterColors['text-500']}>
                        Alert
                      </Typography>
                      <div className={styles.content_alert_heading}>
                        <Typography variant="body-medium" color={carterColors['text-600']}>
                          {alert?.metricName}
                        </Typography>
                        <Typography
                          variant="body-semibold"
                          color={
                            alert?.actualValue < alert?.benchmarkValue
                              ? carterColors['red-500']
                              : carterColors['text-900']
                          }
                        >
                          {alert?.actualValue}
                        </Typography>
                        <Typography variant="body-semibold" color={carterColors['text-900']}>
                          / {alert?.benchmarkValue || '0'}
                        </Typography>
                      </div>
                      <div className={styles.content_alert_heading}>
                        <Typography
                          variant="body-semibold"
                          color={alert?.deviationPct < 0 ? carterColors['red-500'] : carterColors['text-900']}
                        >
                          {alert?.deviationPct || '0'}%
                        </Typography>
                        <Typography variant="body-semibold" color={carterColors['text-900']}>
                          vs target
                        </Typography>
                      </div>
                    </div>
                    {alert?.alertRecommendations?.map(
                      recommendations =>
                        recommendations && (
                          <CarterAccordion
                            title={
                              <AccordionTitle
                                rec={recommendations}
                                onApply={onApply}
                                isApplying={applyingId === recommendations.id}
                                applyStatus={applyingId === recommendations.id ? applyStatus : null}
                              />
                            }
                            contentPadding="0px"
                            iconPosition="start"
                            expandIcon={<ChevronDownIcon color={carterColors['brand-600']} />}
                            summaryExpandedBorder={`1px solid ${
                              applyingId === recommendations.id && applyStatus
                                ? applyStatus.includes('FAILED')
                                  ? carterColors['red-500']
                                  : carterColors['green-500']
                                : carterColors['brand-300']
                            }`}
                            themeProps={{
                              container: {
                                className: [
                                  styles.campaigns_accordion_container,
                                  applyingId === recommendations.id && applyStatus
                                    ? applyStatus.includes('FAILED')
                                      ? styles.accordion_failed
                                      : styles.accordion_success
                                    : '',
                                ]
                                  .filter(Boolean)
                                  .join(' '),
                              },
                            }}
                          >
                            <div className={styles.accordion_wrapper}>
                              <Typography variant="body-medium" color={carterColors['text-800']}>
                                {recommendations.actionDetail}
                              </Typography>
                            </div>
                          </CarterAccordion>
                        ),
                    )}
                  </div>
                ))
              ) : (
                <NoChangesPlaceholder message={NO_RECOMMENDATIONS_MSG} />
              )}
            </div>
          </div>
        ))
      ) : (
        <NoChangesPlaceholder message={NO_RECOMMENDATIONS_MSG} withPadding />
      )}
    </div>
  </div>
);

const NeedAttentionSectionComponent = ({
  socialCampaignId,
  selectedChannel,
}: {
  socialCampaignId: string;
  selectedChannel: string;
}) => {
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [applyStatus, setApplyStatus] = useState<string | null>(null);

  const { data: offsiteCampaignsAlerts, mutate: refetchAlerts } = useSWR(
    socialCampaignId
      ? {
          key: 'offsite-campaigns-alerts',
          socialCampaignId,
          selectedChannel,
        }
      : null,
    async payload => {
      return socialCampaignService.offsiteCampaignAlerts(
        {
          filters: { campaignId: payload.socialCampaignId, channelCode: payload.selectedChannel },
        },
        { silent: true },
      );
    },
  );

  const handleApply = async (recommendationId: string) => {
    setApplyingId(recommendationId);
    const response = await socialCampaignService.ApplyOffsiteRecommendation({ recommendationId });
    const status = response?.data?.applyOffsiteRecommendation?.status ?? null;
    setApplyStatus(status);
    setTimeout(async () => {
      await refetchAlerts();
      setApplyingId(null);
      setApplyStatus(null);
    }, 2000);
  };

  return (
    <>
      {offsiteCampaignsAlerts && offsiteCampaignsAlerts.length > 0 ? (
        offsiteCampaignsAlerts.map(
          campaign =>
            campaign && (
              <NeedAttentionCampaignRow
                key={campaign.dspCampaignId}
                campaign={campaign}
                onApply={handleApply}
                applyingId={applyingId}
                applyStatus={applyStatus}
              />
            ),
        )
      ) : (
        <NoChangesPlaceholder message={NO_RECOMMENDATIONS_MSG} withPadding />
      )}
    </>
  );
};

export default NeedAttentionSectionComponent;
