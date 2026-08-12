import React from 'react';
import { Badge, Card, carterColors, Table, Typography } from 'carter-dsl';
import { ChartSpline, Eye, FileChartLine, MousePointerClick } from 'lucide-react';
import useSWR from 'swr';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import { numericHelper } from '@/common/helpers';
import { budgetDivideByHundred } from '@/common/social.helper';
import { getEstimatedPerformanceColumns } from '../helpers/media-plan-overview.helper';
import styles from '../styles/media-plan-estimated-performance.module.scss';

interface IMediaPlanEstimatedPerformanceSection {
  unifiedCampaignId?: string;
}

const mediaPlanService = new UnifiedMediaPlanService();

const MediaPlanEstimatedPerformanceSection: React.FC<IMediaPlanEstimatedPerformanceSection> = ({
  unifiedCampaignId,
}) => {
  const { data: estimatedPerformance } = useSWR(
    unifiedCampaignId ? { key: 'media-plan-estimated-performance', unifiedCampaignId } : null,
    ({ unifiedCampaignId: id }) =>
      mediaPlanService.getMediaPlanEstimatedPerformance({ unifiedCampaignId: id }, { silent: true }),
  );

  const summary = estimatedPerformance?.summary;

  return (
    <Card className={styles.estimated_container}>
      <div className={styles.estimated_header}>
        <div className={styles.estimated_header_text}>
          <Typography variant="body-strong">Estimated Performance</Typography>
          <Badge status="notice" icon={<ChartSpline />}>
            ML forecast
          </Badge>
        </div>
        <Typography variant="label-default" color={carterColors['neutral-700']}>
          Projected impressions, clicks, and ROAS for the full flight, modeled from your budget, goal CPM, and bid
          strategies — shown overall and split by channel.
        </Typography>
      </div>
      <div className={styles.estimated_card_container}>
        <Card className={styles.estimated_card}>
          <div className={styles.estimated_card_header}>
            <Typography variant="label-default" color={carterColors['neutral-700']}>
              Est. Impressions
            </Typography>
            <div className={styles.estimated_card_header_icon} style={{ backgroundColor: carterColors['green-100'] }}>
              <Eye />
            </div>
          </div>
          <div className={styles.estimated_card_body}>
            <Typography variant="heading-large">
              {numericHelper(summary?.estimatedImpressions, { shorten: true, trimTo: 2 })}
            </Typography>
            <Typography variant="label-default" color={carterColors['text-tertiary']}>
              Across all {summary?.channelCount ? summary.channelCount : 0} channels
            </Typography>
          </div>
        </Card>
        <Card className={styles.estimated_card}>
          <div className={styles.estimated_card_header}>
            <Typography variant="label-default" color={carterColors['neutral-700']}>
              Est. Clicks
            </Typography>
            <div className={styles.estimated_card_header_icon} style={{ backgroundColor: carterColors['red-100'] }}>
              <MousePointerClick color={carterColors['red-500']} />
            </div>
          </div>
          <div className={styles.estimated_card_body}>
            <Typography variant="heading-large">
              {numericHelper(summary?.estimatedClicks, { shorten: true, trimTo: 1 })}
            </Typography>
            <Typography variant="label-default" color={carterColors['text-tertiary']}>
              Blended CTR{' '}
              {summary?.blendedCtr
                ? numericHelper(summary?.blendedCtr * 100, { trimTo: 2, append: '%', appendPosition: 'end' })
                : '0%'}{' '}
            </Typography>
          </div>
        </Card>
        <Card className={styles.estimated_card}>
          <div className={styles.estimated_card_header}>
            <Typography variant="label-default" color={carterColors['neutral-700']}>
              Overall ROAS
            </Typography>
            <div className={styles.estimated_card_header_icon} style={{ backgroundColor: carterColors['orange-100'] }}>
              <FileChartLine color={carterColors['orange-700']} />
            </div>
          </div>
          <div className={styles.estimated_card_body}>
            <Typography variant="heading-large">
              {numericHelper(summary?.overallRoas, { trimTo: 2, append: 'x', appendPosition: 'end' })}
            </Typography>
            <Typography variant="label-default" color={carterColors['text-tertiary']}>
              Est. revenue{' '}
              {summary?.estimatedRevenueCents
                ? numericHelper(budgetDivideByHundred(summary?.estimatedRevenueCents), {
                    append: '$',
                    appendPosition: 'start',
                  })
                : '$0'}
            </Typography>
          </div>
        </Card>
      </div>
      <div className={styles.channel_split_container}>
        <div className={styles.channel_split_header_text}>
          <Typography variant="body-strong">Channel-level split</Typography>
          <Typography variant="label-default" color={carterColors['neutral-700']}>
            View performance breakdowns across individual channels to compare results and optimize spend allocation.
          </Typography>
        </div>
        <Table
          data={estimatedPerformance?.channels ?? []}
          columns={getEstimatedPerformanceColumns(estimatedPerformance?.overall)}
          showSummaryRow
          hidePagination
          fixedColumns={{ left: 0, right: 0 }}
          fallback={{
            title: 'No channel level breakdown available',
            description: 'Channel level breakdown will appear once available.',
          }}
          tableTitle={
            <Typography variant="body-strong">Items Found: {estimatedPerformance?.channels.length}</Typography>
          }
        />
      </div>
    </Card>
  );
};

export default MediaPlanEstimatedPerformanceSection;
