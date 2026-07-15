import React, { useEffect, useMemo, useState } from 'react';
import { carterColors, NoDataPlaceholder, Typography } from 'shyftlabs-dsl';
import { EnumOffsiteTargetingDimension, OffsiteCampaignTargetingPerformanceQueryVariables } from 'types';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useSWR from 'swr';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

type TargetingPerformanceVariables = Omit<OffsiteCampaignTargetingPerformanceQueryVariables, 'campaignIds'> &
  (
    | { campaignIds: Array<string> | string; adItemIds?: never }
    | { adItemIds: Array<string> | string; campaignIds?: never }
  );
type TargetingPerformanceInput = TargetingPerformanceVariables & OffsiteCampaignTargetingPerformanceQueryVariables;
import { toTitleCase } from '@/common/utils';
import { useDSPChannelTitle, useDSPChannelTitleResolver } from '@/common/hooks/dsp-channel-title.hook';
import { convertToTitleCase } from '@/common/helpers';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { getPerformanceChannelChartColor } from '@/modules/social-campaign-details/helpers/performance-tab-channel-colors.helper';
import styles from '../styles/targeting-performance-tab-common.module.scss';
import { impressionChartColors } from '../helper/table.helper';
import CohortTableComponent from './cohort-table.component';

interface ITargetingPerformanceTabConfiguration {
  socialCampaignAdItemId: string;
  filteringDSPChannelCode?: string | undefined;
  activeFlow: string;
}
const getColor = (index: number): string => {
  return impressionChartColors[index % impressionChartColors.length];
};

const transformAgeLabel = (label: string): string => {
  if (/^18[\-–]24$/.test(label)) return '13-24';
  if (/^25[\-–]34$/.test(label)) return '25-34';
  if (/^35[\-–]44$/.test(label)) return '35-44';
  if (/^45/.test(label)) return '45+';
  return 'Others';
};

const sortAgeGroups = <T extends { name: string }>(items: T[]): T[] =>
  [...items].sort((a, b) => {
    if (a.name === 'Others') return 1;
    if (b.name === 'Others') return -1;
    return 0;
  });

const AudienceTabComponent = ({
  socialCampaignAdItemId,
  filteringDSPChannelCode,
  activeFlow,
}: ITargetingPerformanceTabConfiguration) => {
  const channelTitle = useDSPChannelTitle(filteringDSPChannelCode);
  const resolveChannelTitle = useDSPChannelTitleResolver();
  const [cachedAge, setCachedAge] = useState<Array<{ name: string; weight: number }>>([]);
  const [cachedAgeComparison, setCachedAgeComparison] = useState<Array<Record<string, string | number>>>([]);
  const [cachedGender, setCachedGender] = useState<Array<{ name: string; weight: number }>>([]);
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
          targetingDimensions: [EnumOffsiteTargetingDimension.AgeGroup, EnumOffsiteTargetingDimension.Gender],
          metric: 'IMPRESSIONS',
        } as TargetingPerformanceInput,
        { silent: true },
      );
    },
  );
  const { data: ageComparisonData } = useSWR(
    {
      key: 'age-comparison-performance',
      socialCampaignAdItemId,
      filteringDSPChannelCode,
      activeFlow,
    },
    payload => {
      const ids = [payload.socialCampaignAdItemId];
      return socialCampaignService.getOffsiteCampaignTargetingPerformance(
        {
          ...(payload.activeFlow === 'Campaign' ? { campaignIds: ids } : { adItemId: payload.socialCampaignAdItemId }),
          targetingDimensions: [EnumOffsiteTargetingDimension.ChannelsAgeGroup],
          metric: 'IMPRESSIONS',
        } as TargetingPerformanceInput,
        { silent: true },
      );
    },
  );

  useEffect(() => {
    if (!targetingPerformance) return;
    if (targetingPerformance.ageGroups) {
      const weightMap = new Map<string, number>();
      targetingPerformance.ageGroups
        .filter((item): item is { name: string; weight: number } => item !== null)
        .forEach(item => {
          const label = transformAgeLabel(item.name);
          weightMap.set(label, (weightMap.get(label) ?? 0) + item.weight);
        });
      setCachedAge(sortAgeGroups(Array.from(weightMap.entries()).map(([name, weight]) => ({ name, weight }))));
    }
    if (targetingPerformance.genders)
      setCachedGender(
        targetingPerformance.genders.filter((item): item is { name: string; weight: number } => item !== null),
      );
  }, [targetingPerformance]);
  useEffect(() => {
    if (!ageComparisonData) return;
    if (ageComparisonData.channelsAgeGroups) {
      const entryMap = new Map<string, Record<string, string | number>>();
      ageComparisonData.channelsAgeGroups
        .filter((bucket): bucket is NonNullable<typeof bucket> => bucket !== null)
        .forEach(bucket => {
          const label = transformAgeLabel(bucket.ageLabel);
          if (!entryMap.has(label)) entryMap.set(label, { ageLabel: label });
          const entry = entryMap.get(label)!;
          bucket.channels?.forEach(channel => {
            if (channel?.name) entry[channel.name] = Number(entry[channel.name] ?? 0) + channel.weight;
          });
        });
      const mapped = Array.from(entryMap.values()).sort((a, b) => {
        if (a.ageLabel === 'Others') return 1;
        if (b.ageLabel === 'Others') return -1;
        return 0;
      });
      setCachedAgeComparison(mapped);
    }
  }, [ageComparisonData]);

  const ageComparisonChannelKeys = useMemo(() => {
    const allKeys = Array.from(
      new Set(
        cachedAgeComparison.flatMap(entry =>
          Object.keys(entry).filter(k => k !== 'ageLabel' && k !== '__typename' && k !== '__chartMax'),
        ),
      ),
    );
    return allKeys.filter(key => cachedAgeComparison.some(entry => Number(entry[key] ?? 0) !== 0));
  }, [cachedAgeComparison]);

  const ageComparisonMaxVal = useMemo(
    () => Math.max(...cachedAgeComparison.flatMap(e => ageComparisonChannelKeys.map(k => Number(e[k] ?? 0))), 1),
    [cachedAgeComparison, ageComparisonChannelKeys],
  );

  const ageComparisonChartData = useMemo(
    () => cachedAgeComparison.map(entry => ({ ...entry, __chartMax: ageComparisonMaxVal })),
    [cachedAgeComparison, ageComparisonMaxVal],
  );

  const hasAgeComparisonData =
    cachedAgeComparison.length > 0 &&
    cachedAgeComparison.some(entry =>
      Object.entries(entry)
        .filter(([key]) => key !== 'ageLabel' && key !== '__typename')
        .some(([, val]) => Number(val) !== 0),
    );

  return (
    <>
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
              — Age Group Split
            </Typography>
          </div>

          {cachedAge?.length !== 0 && cachedAge.some(item => item.weight !== 0) ? (
            <div className={styles.pie_stats_row}>
              <ResponsiveContainer width="60%" height={300}>
                <PieChart margin={{ left: 80, right: 80, top: 20, bottom: 20 }}>
                  <Pie data={cachedAge || []} cx="50%" cy="50%" innerRadius={70} outerRadius={100} dataKey="weight">
                    {cachedAge?.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={getColor(index)} />
                    ))}
                  </Pie>

                  <Tooltip
                    labelFormatter={() => ''}
                    formatter={(_value, name, item) => [
                      `${item.payload.weight.toFixed(0)}%`,
                      convertToTitleCase((String(name) || '').replace(/ /g, '_')),
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className={styles.stat_list}>
                {cachedAge?.map((item, index) => (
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
        <div className={styles.audience_panel}>
          <div className={styles.audience_panel_title}>
            <div
              className={styles.panel_dot}
              style={{ background: getPerformanceChannelChartColor(filteringDSPChannelCode ?? '') }}
            />
            <Typography variant="caption-bold" color={carterColors['text-900']}>
              {channelTitle ?? toTitleCase(filteringDSPChannelCode ?? '')}
            </Typography>
            <Typography variant="caption-regular" color={carterColors['text-500']}>
              — Gender Split
            </Typography>
          </div>
          {cachedGender?.length !== 0 ? (
            <div className={styles.gender_list}>
              {cachedGender?.map((item, index) => (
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
          ) : (
            <div className={styles.no_gender_data}>
              <Typography>No Data Found</Typography>
            </div>
          )}
          <div className={styles.age_comparison_section}>
            <Typography variant="caption-bold" color={carterColors['text-900']}>
              Age Comparison Across Channels
            </Typography>
            {hasAgeComparisonData ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={ageComparisonChartData} margin={{ left: 20, right: 20, top: 40, bottom: 20 }}>
                  <XAxis dataKey="ageLabel" axisLine={false} tickLine={false} interval={0} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    domain={[0, ageComparisonMaxVal]}
                    tickFormatter={(val: number) => `${val}%`}
                  />
                  <defs>
                    {ageComparisonChannelKeys.map((key, index) => (
                      <linearGradient key={key} id={`acBarGradient-${index}`} x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor={getPerformanceChannelChartColor(key)} stopOpacity="0.7" />
                        <stop offset="100%" stopColor={getPerformanceChannelChartColor(key)} />
                      </linearGradient>
                    ))}
                  </defs>
                  <Tooltip
                    cursor={{ fill: 'transparent' }}
                    content={({ active, payload }: any) => {
                      if (!active || !payload?.length) return null;
                      const entry = payload[0]?.payload;
                      const rows = ageComparisonChannelKeys.filter(k => Number(entry[k] ?? 0) > 0);
                      if (!rows.length) return null;
                      return (
                        <div
                          style={{
                            background: '#fff',
                            border: '1px solid #e0e0e0',
                            borderRadius: 6,
                            padding: '8px 12px',
                          }}
                        >
                          <p style={{ margin: '0 0 4px', fontWeight: 600 }}>{entry.ageLabel}</p>
                          {rows.map(k => (
                            <p key={k} style={{ margin: '2px 0' }}>
                              {resolveChannelTitle(k)}: {Number(entry[k])}%
                            </p>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="__chartMax"
                    shape={(props: any) => {
                      const { x, y, width, height, payload } = props;
                      const gap = 4;
                      const r = 6;
                      const activeChannels = ageComparisonChannelKeys
                        .map((k, idx) => ({ key: k, value: Number(payload[k] ?? 0), idx }))
                        .filter(ch => ch.value > 0);
                      if (!activeChannels.length) return <g />;
                      const totalGap = gap * (activeChannels.length - 1);
                      const barW = Math.max((width - totalGap) / activeChannels.length, 4);
                      return (
                        <g>
                          {activeChannels.map((ch, i) => {
                            const barH = Math.max((ch.value / ageComparisonMaxVal) * height, 2);
                            const bx = x + i * (barW + gap);
                            const by = y + height - barH;
                            const rad = Math.min(r, barW / 2, barH);
                            const d = [
                              `M${bx + rad},${by}`,
                              `H${bx + barW - rad}`,
                              `Q${bx + barW},${by} ${bx + barW},${by + rad}`,
                              `V${by + barH} H${bx}`,
                              `V${by + rad} Q${bx},${by} ${bx + rad},${by} Z`,
                            ].join(' ');
                            return <path key={ch.key} d={d} fill={`url(#acBarGradient-${ch.idx})`} fillOpacity={0.8} />;
                          })}
                        </g>
                      );
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className={styles.no_age_comparison_data}>
                <Typography>No Data Found</Typography>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className={styles.cohort_wrapper}>
        <div className={styles.cohort_heading_wrapper}>
          <div className={styles.panel_dot} />
          <Typography variant="caption-bold" color={carterColors['text-900']}>
            {channelTitle ?? filteringDSPChannelCode}
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-500']}>
            — Cohort Performance
          </Typography>
          <div className={styles.text_dot} />
          <Typography variant="caption-regular" color={carterColors['text-500']}>
            no cohorts linked to this campaign
          </Typography>
        </div>
        <CohortTableComponent />
      </div>
    </>
  );
};

export default AudienceTabComponent;
