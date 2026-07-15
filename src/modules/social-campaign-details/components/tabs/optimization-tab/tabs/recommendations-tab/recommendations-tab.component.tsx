import { CarterAccordion, carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import { RecommendationEntry, RecommendationGroup, UnifiedCampaign } from 'types';
import useSWR from 'swr';
import { useMemo } from 'react';
import { ChevronDownIcon } from '@/lib/icons';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import NoChangesPlaceholder from '../../common/no-changes-placeholder.component';
import OptimizationControls, { OptimizationControlsState } from '../../common/optimization-controls.component';
import styles from './recommendations-tab.module.scss';

interface IRecommendationTabProps {
  campaign?: UnifiedCampaign;
  controlsState?: OptimizationControlsState;
  onControlToggle?: (key: keyof OptimizationControlsState) => void;
}

const AccordionChildTitle = ({ rec }: { rec: RecommendationEntry }) => (
  <div className={styles.content_accordion_header}>
    <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={80}>
      {rec.actionLabel}
    </Typography>
    <div className={styles.content_header_tag_wrapper}>
      <StatusChip label={rec.priority ?? ''} variant={(rec.priority?.toLowerCase() as any) ?? 'active'} />
      <StatusChip
        label={rec.riskLevel ?? ''}
        variant={(rec.riskLevel?.split(' ')[0].toLowerCase() as any) ?? 'active'}
      />
      {rec.upliftLabel && <StatusChip label={rec.upliftLabel} variant="active" />}
    </div>
  </div>
);

const RecommendationTab = ({ campaign, controlsState, onControlToggle }: IRecommendationTabProps) => {
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);

  const { data: offsiteCampaignsRecommendations } = useSWR(
    campaign?.id
      ? {
          key: 'offsite-campaigns-recommendations',
          socialCampaignId: campaign.id,
        }
      : null,
    async payload => {
      return socialCampaignService.offsiteCampaignRecommendations(
        {
          filters: { campaignId: payload.socialCampaignId },
        },
        { silent: true },
      );
    },
  );

  const getSummaryBorderColor = (type?: string | null) => {
    return (
      {
        critical: carterColors['red-700'],
        warning: carterColors['yellow-700'],
        info: carterColors['brand-700'],
      }[type?.toLowerCase() ?? ''] ?? carterColors['brand-400']
    );
  };

  const getAccordionTitle = (group: RecommendationGroup) => {
    return (
      <div className={styles.accordion_main_header}>
        <div className={styles.main_header_title_wrapper}>
          <div className={styles.main_header_tag_wrapper}>
            <StatusChip label={group.type ?? ''} variant={(group.type?.toLowerCase() as any) ?? 'active'} />
          </div>
          <div className={styles.dot} />
          <div className={styles.main_header_title_container}>
            <Typography variant="body-semibold" color={carterColors['text-800']} trimLength={80}>
              {group.data?.length} entities
            </Typography>
            <div className={styles.dot} />
            <Typography variant="body-semibold" color={carterColors['text-800']} trimLength={80}>
              {group.data
                ?.map(d => d?.channelCode)
                .filter(Boolean)
                .join(', ')}
            </Typography>
          </div>
        </div>
        <Typography variant="body-semibold" color={carterColors['text-800']} horizontalPadding="16px">
          {group.data?.reduce((sum, d) => sum + (d?.recommendations?.length ?? 0), 0) ?? 0} recommendations
        </Typography>
      </div>
    );
  };

  return (
    <div className={styles.recommendation_container}>
      {controlsState && onControlToggle && <OptimizationControls state={controlsState} onToggle={onControlToggle} />}
      <div className={styles.body_container}>
        {offsiteCampaignsRecommendations?.totalCount !== 0 ? (
          offsiteCampaignsRecommendations?.recommendationGroups?.map(
            recommendations =>
              recommendations && (
                <CarterAccordion
                  title={getAccordionTitle(recommendations)}
                  defaultOpen
                  contentPadding="0px"
                  expandIcon={<ChevronDownIcon color={carterColors['brand-600']} />}
                  summaryBorder={{ bottom: `1px solid ${getSummaryBorderColor(recommendations.type)}` }}
                  themeProps={{
                    container: { className: styles.accordion_container },
                  }}
                >
                  <div className={styles.accordion_wrapper}>
                    {recommendations?.data && recommendations?.data.length > 0 ? (
                      recommendations?.data?.map(adItem => (
                        <div className={styles.content_wrapper} key={adItem?.dspAdItemId}>
                          <div className={styles.content_header}>
                            <img
                              src={adItem?.logoUrl as string}
                              width={20}
                              height={20}
                              alt={adItem?.channelCode as string}
                            />
                            <Typography variant="body-bold" color={carterColors['text-900']} trimLength={50}>
                              {adItem?.dspAdItemName}
                            </Typography>
                            <StatusChip label="Ad Item" variant="completed" />
                          </div>
                          <div className={styles.content_body}>
                            {adItem?.recommendations && adItem?.recommendations.length > 0 ? (
                              adItem?.recommendations?.map(
                                rec =>
                                  rec && (
                                    <CarterAccordion
                                      key={rec?.id}
                                      iconPosition="start"
                                      title={<AccordionChildTitle rec={rec} />}
                                      contentPadding="0px"
                                      expandIcon={<ChevronDownIcon color={carterColors['brand-600']} />}
                                      summaryExpandedBorder={`1px solid ${carterColors['brand-300']}`}
                                      themeProps={{
                                        container: { className: styles.content_accordion_container },
                                      }}
                                    >
                                      <div className={styles.content_accordion_wrapper}>
                                        <Typography variant="body-medium" color={carterColors['text-800']}>
                                          {rec?.actionDetail}
                                        </Typography>
                                      </div>
                                    </CarterAccordion>
                                  ),
                              )
                            ) : (
                              <NoChangesPlaceholder message="No New Recommendations. Your campaigns are performing optimally." />
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <NoChangesPlaceholder message="No New Recommendations. Your campaigns are performing optimally." />
                    )}
                  </div>
                </CarterAccordion>
              ),
          )
        ) : (
          <NoChangesPlaceholder
            message="No New Recommendations. Your campaigns are performing optimally."
            withPadding
          />
        )}
      </div>
    </div>
  );
};

export default RecommendationTab;
