import React, { useEffect, useMemo, useState } from 'react';
import {
  EnumOffsiteTargetingDimension,
  OffsiteCampaignTargetingPerformanceQueryVariables,
  TopPerformingGeoQueryVariables,
} from 'types';
import useSWR from 'swr';

type TargetingPerformanceVariables = Omit<OffsiteCampaignTargetingPerformanceQueryVariables, 'campaignIds'> &
  (
    | { campaignIds: Array<string> | string; adItemIds?: never }
    | { adItemIds: Array<string> | string; campaignIds?: never }
  );
type TargetingPerformanceInput = TargetingPerformanceVariables & OffsiteCampaignTargetingPerformanceQueryVariables;

type TopGeoVariables = Omit<TopPerformingGeoQueryVariables, 'campaignIds'> &
  (
    | { campaignIds: Array<string> | string; adItemIds?: never }
    | { adItemIds: Array<string> | string; campaignIds?: never }
  );
type TopGeoInput = TopGeoVariables & TopPerformingGeoQueryVariables;
import { ButtonGroup, carterColors, NoDataPlaceholder, Typography } from 'shyftlabs-dsl';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

import { toTitleCase } from '@/common/utils';
import { useDSPChannelTitle, useDSPChannelTitleResolver } from '@/common/hooks/dsp-channel-title.hook';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { getPerformanceChannelChartColor } from '@/modules/social-campaign-details/helpers/performance-tab-channel-colors.helper';
import { convertToTitleCase } from '@/common/helpers';
import styles from '../styles/targeting-performance-tab-common.module.scss';
import { impressionChartColors } from '../helper/table.helper';

interface ITargetingPerformanceTabConfiguration {
  socialCampaignAdItemId: string;
  filteringDSPChannelCode?: string | undefined;
  activeFlow: string;
}

const getColor = (index: number): string => {
  return impressionChartColors[index % impressionChartColors.length];
};
const GeoTabComponent = ({
  socialCampaignAdItemId,
  filteringDSPChannelCode,
  activeFlow,
}: ITargetingPerformanceTabConfiguration) => {
  const channelTitle = useDSPChannelTitle(filteringDSPChannelCode);
  const resolveChannelTitle = useDSPChannelTitleResolver();
  const [selectedCrossChannelFilter, setSelectedCrossChannelFilter] = useState<string | undefined>(undefined);

  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { data: geoData } = useSWR(
    {
      key: 'geo-performance',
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
          targetingDimensions: [EnumOffsiteTargetingDimension.Country],
          metric: 'IMPRESSIONS',
        } as TargetingPerformanceInput,
        { silent: true },
      );
    },
  );

  const { data: channelGeoData } = useSWR(
    {
      key: 'channel-os-performance',
      socialCampaignAdItemId,
      activeFlow,
    },
    payload => {
      const ids = [payload.socialCampaignAdItemId];
      return socialCampaignService.TopPerformingGeo(
        {
          ...(payload.activeFlow === 'Campaign' ? { campaignIds: ids } : { adItemId: payload.socialCampaignAdItemId }),
        } as TopGeoInput,
        { silent: true },
      );
    },
  );

  const crossChannelFilterOption = channelGeoData?.data.map(item => ({
    label: item.name === 'OTHERS' ? 'OTHERS' : item.name.substring(0, 2),
    value: item.name,
  }));

  useEffect(() => {
    if (crossChannelFilterOption?.length && !selectedCrossChannelFilter) {
      setSelectedCrossChannelFilter(crossChannelFilterOption[0].value);
    }
  }, [crossChannelFilterOption]);

  const geoLocations =
    geoData?.geoLocations
      ?.filter((item): item is NonNullable<typeof item> => item !== null && item.weight !== 0)
      .map(item => ({
        name: (item.geography.city ?? item.geography.state ?? item.geography.country ?? 'OTHERS').toUpperCase(),
        weight: item.weight,
      })) ?? [];

  const selectedGeoChannels =
    channelGeoData?.data
      .find(item => item.name === selectedCrossChannelFilter)
      ?.channels?.filter((c): c is NonNullable<typeof c> => c !== null) ?? [];

  const handleTabChange = (label: string) => {
    const option = crossChannelFilterOption?.find(opt => opt.label === label);
    if (option) setSelectedCrossChannelFilter(option.value);
  };

  return (
    <div className={styles.tab_content}>
      <div className={styles.tab_panel}>
        <div className={styles.panel_title}>
          <div
            className={styles.panel_dot}
            style={{ background: getPerformanceChannelChartColor(filteringDSPChannelCode ?? '') }}
          />
          <Typography variant="body-bold" color={carterColors['text-900']}>
            {channelTitle ?? toTitleCase(filteringDSPChannelCode ?? '')}
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-500']}>
            — Impression share by Geo
          </Typography>
        </div>

        {geoLocations.length > 0 ? (
          <div className={styles.pie_stats_row}>
            <ResponsiveContainer width="60%" height={300}>
              <PieChart margin={{ left: 80, right: 80, top: 20, bottom: 20 }}>
                <Pie data={geoLocations} cx="50%" cy="50%" innerRadius={70} outerRadius={100} dataKey="weight">
                  {geoLocations.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={getColor(index)} />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(_value, name, item) => [
                    `${item.payload.weight}%`,
                    convertToTitleCase(String(name).replace(/ /g, '_')),
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className={styles.stat_list}>
              {geoLocations.map((item, index) => (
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
      <div className={styles.tab_panel}>
        <div className={styles.cross_channel_header}>
          <Typography variant="body-bold" color={carterColors['text-900']}>
            Cross-channel
          </Typography>
          <div className={styles.filter_tabs}>
            <ButtonGroup
              key={selectedCrossChannelFilter}
              initialActive={crossChannelFilterOption?.find(opt => opt.value === selectedCrossChannelFilter)?.label}
              buttons={crossChannelFilterOption as { label: string; value: string }[]}
              onClick={value => handleTabChange(value)}
            />
          </div>
        </div>
        {selectedGeoChannels.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={selectedGeoChannels}
              layout="vertical"
              margin={{ left: 20, right: 50, top: 40, bottom: 20 }}
              barSize={25}
            >
              <XAxis type="number" domain={[0, 100]} axisLine={false} tickLine={false} unit="%" />
              <YAxis
                type="category"
                axisLine={false}
                tickLine={false}
                width={60}
                dataKey="channelCode"
                tickFormatter={(val: string) => resolveChannelTitle(val)}
              />
              <Tooltip
                cursor={{ fill: 'transparent' }}
                labelFormatter={() => ''}
                formatter={(value: number, _name: string, props: any) => [
                  `${value}`,
                  resolveChannelTitle(props.payload.channelCode),
                ]}
              />
              <defs>
                {selectedGeoChannels.map((data, index) => {
                  const baseColor = getPerformanceChannelChartColor(data.channelCode);

                  return (
                    <linearGradient
                      key={`gradient-${index}`}
                      id={`gradient-${index}`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor={baseColor} />
                      <stop offset="100%" stopColor={baseColor} stopOpacity="0.5" />
                    </linearGradient>
                  );
                })}
              </defs>
              <Bar
                dataKey="weight"
                unit="%"
                label={{
                  position: 'right',
                  formatter: (val: number) => `${val}%`,
                  fontSize: 12,
                }}
                shape={(props: any) => {
                  if (!props.value || props.value === 0) return <g />;
                  const { x, y, height, fill } = props;
                  const w = Math.max(props.width ?? 0, 4);
                  const r = Math.min(6, height / 2, w);
                  return <rect x={x} y={y} width={w} height={height} fill={fill} rx={r} ry={r} />;
                }}
              >
                {selectedGeoChannels.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={`url(#gradient-${index})`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className={styles.no_data}>
            <NoDataPlaceholder description="No data available to display this chart" />
          </div>
        )}
      </div>
    </div>
  );
};

export default GeoTabComponent;
