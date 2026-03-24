import React, { useMemo, useState } from 'react';
import { ButtonGroup, Tooltip as DSLTooltip, Typography, carterColors } from 'shyftlabs-dsl';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import useSWR from 'swr';
import { InfoIcon } from '@/lib/icons';
import AdItemService from '@/services/ad-item/ad-item.service';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import {
  engagementTooltipIntervals,
  getPeakEngagementConfig,
  peakEngagementEnum,
} from '@/modules/ad-item-details/helper/ad-item-insights.helper';
import styles from './ad-item-engagement.module.scss';

const AdItemEngagement = () => {
  const adItemService = useMemo(() => new AdItemService(), []);
  const { adItem } = useAdItemDetailsView();

  const { data: engagementData } = useSWR({ key: 'ad-item-peak-engagement-insights', id: adItem?.id }, payload =>
    payload.id ? adItemService.getPeakEngagementInsights({ id: Number(payload.id) }, { silent: true }) : undefined,
  );

  const engagementInsights = engagementData?.adItemEngagementInsights;

  const [toggleButton, setToggleButton] = useState<'hourlyInsights' | 'weeklyInsights'>('hourlyInsights');
  const chartConfig = getPeakEngagementConfig(toggleButton);

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header_container}>
        <div className={styles.title_wrapper}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Peak Engagement
          </Typography>
          <DSLTooltip title="Peak Engagement shows the performance of your Ad throughout the interval and week.">
            <InfoIcon size={16} />
          </DSLTooltip>
        </div>
        <ButtonGroup
          buttons={peakEngagementEnum}
          onClick={(label: string) => {
            setToggleButton(label === 'Hourly' ? 'hourlyInsights' : 'weeklyInsights');
          }}
        />
      </div>

      {/* Chart */}
      <div className={styles.body_container}>
        {engagementInsights && engagementInsights?.[toggleButton] && engagementInsights?.[toggleButton].length !== 0 ? (
          <ResponsiveContainer width="100%" height={500}>
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={engagementInsights[toggleButton]}>
              <PolarGrid polarAngles={chartConfig.polarAngles} />
              <PolarAngleAxis dataKey="interval" tickFormatter={chartConfig.formatTick} tick={{ dy: 6 }} />
              <PolarRadiusAxis
                angle={90}
                domain={[
                  0,
                  Math.max(
                    1, // fallback to preserve UI
                    Math.max(...engagementInsights[toggleButton].map(d => Math.max(d.impressions, d.clicks))) * 1.1,
                  ),
                ]}
                tick={{ fill: 'transparent' }}
                tickCount={8}
              />

              <Radar
                name="Impressions"
                dataKey="impressions"
                stroke={carterColors['brand-300']}
                fill={carterColors['brand-300']}
                fillOpacity={0.3}
              />
              <Radar
                name="Clicks"
                dataKey="clicks"
                stroke={carterColors['yellow-500']}
                fill={carterColors['yellow-500']}
                fillOpacity={0.3}
              />
              <Legend />
              <Tooltip cursor={false} labelFormatter={(value) => engagementTooltipIntervals[value as number] || value} />
            </RadarChart>
          </ResponsiveContainer>
        ) : (
          <div className={styles.no_data}>
            <Typography>No Data Found</Typography>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdItemEngagement;
