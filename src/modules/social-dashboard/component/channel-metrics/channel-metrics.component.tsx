/* eslint-disable react/no-unstable-nested-components */
import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { PriorityFilters, Typography, carterColors } from 'shyftlabs-dsl';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useSWR from 'swr';
import { numericHelper } from '@/common/helpers';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { SocialCompProps } from '../../helpers/social';
import { SocialHelpers } from '../../helpers/social.helpers';

import styles from './channel-metrics.module.scss';

// Metric icon mapping
// const METRIC_ICONS = {
//   CTR: Target,
//   ROAS: TrendingUp,
//   CPM: BarChart3,
//   REACH: Eye,
// };

interface CrossPlatformChannelResponse {
  name: string;
  metrics: {
    DV360: number;
    META_FACEBOOK: number;
    META_INSTAGRAM: number;
    YAHOO_DSP: number;
  };
  __typename?: string;
}

interface ChannelMetricsProps extends SocialCompProps {
  crossPlatformChannelPerformance?: (CrossPlatformChannelResponse | null)[] | null;
}

export const ChannelMetricsComponent = ({ crossPlatformChannelPerformance }: ChannelMetricsProps) => {
  const [selectedMetric, setSelectedMetric] = useState('CTR');

  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const { data: dspChannelsData } = useSWR(
    'dsp-channels-logos',
    () =>
      dspChannelsService.getDSPChannels(
        {
          page: 1,
          pageSize: 100,
          filters: {},
          sort: '',
        },
        { silent: true },
      ),
    { revalidateOnFocus: false },
  );

  const channelLogos = useMemo(() => {
    if (!dspChannelsData?.content) return {};

    const logoMapping: Record<string, string> = {};

    dspChannelsData.content.forEach(channel => {
      if (channel?.code && channel?.logoUrl) {
        logoMapping[channel.code] = channel.logoUrl;
      }
    });

    return logoMapping;
  }, [dspChannelsData]);

  // Create channel name mapping from API data
  const channelNames = useMemo(() => {
    if (!dspChannelsData?.content) return {};

    const nameMapping: Record<string, string> = {};

    dspChannelsData.content.forEach(channel => {
      if (channel?.code && channel?.name) {
        nameMapping[channel.code] = channel.name;
      }
    });

    return nameMapping;
  }, [dspChannelsData]);

  const colors = [
    '#2761D9', // blue
    '#0FA2E7', // light blue
    '#16A149', // green
    '#F59F0B', // orange
  ];

  const getColor = (index: number): string => {
    return colors[index % colors.length];
  };

  // Transform data for chart
  const chartData = useMemo(() => {
    if (!crossPlatformChannelPerformance) return [];

    const selectedMetricData = crossPlatformChannelPerformance.find(item => item && item.name === selectedMetric);

    if (!selectedMetricData) return [];

    const data = Object.entries(selectedMetricData.metrics).map(([channel, value]) => ({
      name: channel,
      value: value || 0,
    }));

    const hasNonZeroData = data.some(entry => entry.value > 0);
    return hasNonZeroData ? data : [];
  }, [crossPlatformChannelPerformance, selectedMetric]);

  // Custom XAxis tick component to display channel icons
  const CustomXAxisTick = ({ x, y, payload }: any) => {
    const channelName = payload.value;
    const logoUrl = channelLogos[channelName];

    return (
      <g transform={`translate(${x},${y})`}>
        {logoUrl && (
          <foreignObject x={-12} y={10} width={24} height={24}>
            <Image src={logoUrl} alt={channelName} width={24} height={24} style={{ display: 'block' }} />
          </foreignObject>
        )}
      </g>
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Channel Metrics
        </Typography>
        <div className={styles.filter_wrapper}>
          <PriorityFilters
            key={`filter-by-${selectedMetric}`}
            hideIcon
            mode="single"
            placeholder={'Filter By'}
            initialValue={SocialHelpers.filters.find(f => f.value === selectedMetric) || SocialHelpers.filters[0]}
            options={SocialHelpers.filters}
            onChange={value => setSelectedMetric(value?.value ?? 'CTR')}
            testId="campaign-status-filter-button"
          />
        </div>
      </div>
      <div className={styles.chart_container}>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={273}>
            <BarChart data={chartData} margin={{ left: 20, right: 20, top: 40, bottom: 20 }}>
              <XAxis dataKey="name" tick={<CustomXAxisTick />} interval={0} />
              <YAxis
                tickFormatter={(val: number, index: number) => {
                  if (index === 0) return '';
                  return numericHelper(val, { trimTo: 5, shorten: true, forceTrim: true });
                }}
              />
              <Tooltip
                cursor={false}
                formatter={(value: any, _name: string, _props: any) => [numericHelper(value), selectedMetric]}
                labelFormatter={(label: string) => channelNames[label] || label}
              />
              <Bar
                dataKey="value"
                fill={getColor(0)}
                radius={[8, 8, 0, 0]}
                barSize={25}
                fillOpacity={0.8}
                minPointSize={1}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className={styles.no_data}>
            <Typography>No Record Found</Typography>
          </div>
        )}
      </div>
    </div>
  );
};
