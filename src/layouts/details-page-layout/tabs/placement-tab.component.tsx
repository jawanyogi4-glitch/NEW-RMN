import React, { useMemo } from 'react';
import { carterColors, NoDataPlaceholder, Typography } from 'shyftlabs-dsl';
import {
  EnumOffsiteTargetingDimension,
  EnumTargeting,
  OffsiteCampaignTargetingPerformanceQueryVariables,
  OffsiteTargetingPerformanceQueryVariables,
} from 'types';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import useSWR from 'swr';
import { Star } from 'lucide-react';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

type TargetingPerformanceVariables = Omit<OffsiteCampaignTargetingPerformanceQueryVariables, 'campaignIds'> &
  (
    | { campaignIds: Array<string> | string; adItemIds?: never }
    | { adItemIds: Array<string> | string; campaignIds?: never }
  );
type TargetingPerformanceInput = TargetingPerformanceVariables & OffsiteCampaignTargetingPerformanceQueryVariables;

type OffsiteTargetingVariables = Omit<OffsiteTargetingPerformanceQueryVariables, 'unifiedCampaignId'> &
  ({ unifiedCampaignId: string; adItemId?: never } | { adItemId: string; unifiedCampaignId?: never });
type OffsiteTargetingInput = OffsiteTargetingVariables & OffsiteTargetingPerformanceQueryVariables;
import { toTitleCase } from '@/common/utils';
import { useDSPChannelTitle } from '@/common/hooks/dsp-channel-title.hook';
import { convertToTitleCase } from '@/common/helpers';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { getPerformanceChannelChartColor } from '@/modules/social-campaign-details/helpers/performance-tab-channel-colors.helper';
import styles from '../styles/targeting-performance-tab-common.module.scss';
import { impressionChartColors } from '../helper/table.helper';

interface ITargetingPerformanceTabConfiguration {
  socialCampaignAdItemId: string;
  filteringDSPChannelCode?: string | undefined;
  activeFlow: string;
}
const placementColor = [carterColors['green-500'], carterColors['light-blue']];
const getColor = (index: number): string => {
  return impressionChartColors[index % impressionChartColors.length];
};

const PlacementTabComponent = ({
  socialCampaignAdItemId,
  filteringDSPChannelCode,
  activeFlow,
}: ITargetingPerformanceTabConfiguration) => {
  const channelTitle = useDSPChannelTitle(filteringDSPChannelCode);
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { data: targetingPerformance } = useSWR(
    {
      key: 'campaign-targeting-performance',
      socialCampaignAdItemId,
      filteringDSPChannelCode,
      activeFlow,
    },
    payload => {
      const ids = [payload.socialCampaignAdItemId];
      return socialCampaignService.getOffsiteCampaignTargetingPerformance(
        {
          ...(payload.activeFlow === 'Campaign' ? { campaignIds: ids } : { adItemId: payload.socialCampaignAdItemId }),
          channelType: payload.filteringDSPChannelCode || null,
          targetingDimensions: [EnumOffsiteTargetingDimension.Placement],
          metric: 'IMPRESSIONS',
        } as TargetingPerformanceInput,
        { silent: true },
      );
    },
  );

  const { data: performancePlacement } = useSWR(
    { key: 'placements-table-performance', socialCampaignAdItemId, filteringDSPChannelCode, activeFlow },
    payload => {
      return socialCampaignService.getOffsiteTargetingPerformance(
        {
          ...(payload.activeFlow === 'Campaign'
            ? { unifiedCampaignId: payload.socialCampaignAdItemId }
            : { adItemId: payload.socialCampaignAdItemId }),
          query: EnumTargeting.Placement,
          channelType: payload.filteringDSPChannelCode || null,
          page: 1,
          pageSize: 10,
          sortBy: '-ctr',
        } as OffsiteTargetingInput,
        {
          silent: true,
        },
      );
    },
  );

  const placements = (targetingPerformance?.placements ?? []).filter(
    (item): item is NonNullable<typeof item> => item !== null && item.weight !== 0,
  );

  const content = performancePlacement?.content ?? [];
  const maxCtr = Math.max(...content.map(d => d?.ctr ?? 0), 0);
  const maxCpm = Math.max(...content.map(d => d?.cpm ?? 0), 0);
  const ctrBarWidth = (val?: number | null) => (maxCtr > 0 && val ? `${((val / maxCtr) * 100).toFixed(2)}%` : 0);
  const cpmBarWidth = (val?: number | null) => (maxCpm > 0 && val ? `${((val / maxCpm) * 100).toFixed(2)}%` : 0);

  return (
    <div className={styles.tab_content}>
      <div className={styles.tab_panel}>
        <div className={styles.panel_title}>
          <div
            className={styles.panel_dot}
            style={{ background: getPerformanceChannelChartColor(filteringDSPChannelCode ?? '') }}
          />
          <Typography variant="caption-bold" color={carterColors['text-900']}>
            {channelTitle ?? toTitleCase(filteringDSPChannelCode ?? '')}
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-500']}>
            — Impression share by Placement
          </Typography>
        </div>

        {placements.length > 0 ? (
          <div className={styles.pie_stats_row}>
            <ResponsiveContainer width="60%" height={300}>
              <PieChart margin={{ left: 80, right: 80, top: 20, bottom: 20 }}>
                <Pie data={placements} cx="50%" cy="50%" innerRadius={70} outerRadius={100} dataKey="weight">
                  {placements.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={getColor(index)} />
                  ))}
                </Pie>

                <Tooltip
                  labelFormatter={() => ''}
                  formatter={(_value, name, item) => [
                    `${item.payload.weight}%`,
                    convertToTitleCase(String(name).replace(/ /g, '_')),
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className={styles.stat_list}>
              {placements.map((item, index) => (
                <div key={index} className={styles.stat_item}>
                  <div key={index} className={styles.stat_row}>
                    <div className={styles.stat_label}>
                      <div
                        className={styles.stat_dot}
                        style={{
                          backgroundColor: getColor(index),
                        }}
                      />
                      <Typography variant="caption-regular" color={carterColors['text-500']}>
                        {convertToTitleCase((item?.name || '').replace(/ /g, '_'))}
                      </Typography>
                    </div>
                    <Typography variant="caption-bold" color={getColor(index)}>
                      <NumericHelper value={item?.weight} config={{ trimTo: 2 }} showTooltip mode="percentage" />
                    </Typography>
                  </div>
                  <div className={styles.progress_track}>
                    <div
                      className={styles.progress_fill}
                      style={{ width: item?.weight ? `${item.weight}%` : 0, background: getColor(index) }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.no_data}>
            <NoDataPlaceholder description="No data available to display this chart" />
          </div>
        )}
      </div>
      <div className={styles.placement_panel}>
        <div className={styles.placement_panel_header}>
          <div className={styles.placement_panel_title_row}>
            <div
              className={styles.panel_dot}
              style={{ background: getPerformanceChannelChartColor(filteringDSPChannelCode ?? '') }}
            />
            <Typography variant="caption-bold" color={carterColors['text-900']}>
              {channelTitle ?? filteringDSPChannelCode}
            </Typography>
            <Typography variant="caption-regular" color={carterColors['text-500']}>
              — Performance by Placement
            </Typography>
          </div>
          <Typography variant="caption-regular" color={carterColors['text-500']}>
            CTR % and Conversions per supported placement type
          </Typography>
        </div>
        {(performancePlacement?.content ?? []).length > 0 ? (
          <div className={styles.placement_card_wrapper}>
            {(performancePlacement?.content || []).map((data, index) => (
              <div className={styles.placement_card}>
                <div className={styles.placement_card_header}>
                  <Typography variant="caption-semibold" color={carterColors['text-800']}>
                    {toTitleCase(data?.label ?? '')}
                  </Typography>
                  {index == 0 && (
                    <div className={styles.best_ctr_badge}>
                      <Star size={12} color={carterColors['green-700']} />
                      <Typography variant="caption-semibold" color={carterColors['green-700']}>
                        Best CTR
                      </Typography>
                    </div>
                  )}
                </div>
                <div className={styles.placement_metrics}>
                  <div className={styles.placement_metric}>
                    <div className={styles.placement_metric_header}>
                      <Typography variant="caption-regular" color={carterColors['text-500']}>
                        CTR
                      </Typography>
                      <Typography
                        variant="caption-semibold"
                        color={data?.ctr === maxCtr ? placementColor[0] : placementColor[1]}
                      >
                        <NumericHelper value={data?.ctr} config={{ trimTo: 2 }} showTooltip mode="percentage" />
                      </Typography>
                    </div>
                    <div className={styles.progress_track}>
                      <div
                        className={styles.progress_fill}
                        style={{
                          width: ctrBarWidth(data?.ctr),
                          background: data?.ctr === maxCtr ? placementColor[0] : placementColor[1],
                        }}
                      />
                    </div>
                  </div>
                  <div className={styles.placement_metric}>
                    <div className={styles.placement_metric_header}>
                      <Typography variant="caption-regular" color={carterColors['text-500']}>
                        CPM
                      </Typography>
                      <Typography
                        variant="caption-semibold"
                        color={data?.cpm === maxCpm ? placementColor[0] : placementColor[1]}
                      >
                        <NumericHelper value={data?.cpm} config={{ trimTo: 2 }} showTooltip mode="none" />
                      </Typography>
                    </div>
                    <div className={styles.progress_track}>
                      <div
                        className={styles.progress_fill}
                        style={{
                          width: cpmBarWidth(data?.cpm),
                          background: data?.cpm === maxCpm ? placementColor[0] : placementColor[1],
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.no_data}>
            <NoDataPlaceholder description="No data available to display this chart" />
          </div>
        )}
      </div>
    </div>
  );
};

export default PlacementTabComponent;
