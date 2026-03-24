import React, { useMemo, useState } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { Skeleton } from '@mui/material';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DATE_FORMAT } from '@/common/constants';
import PerformanceCard from '@/modules/dashboard/components/common/performance-card.component';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { formatNumber, numericHelper } from '@/common/helpers';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import styles from '../styles/social-campaigns.module.scss';
import { SocialCampaignPerformanceHelper } from '../helpers/campaign-performance.helper';

interface ISocialCampaignPerformance {
  title?: string;
  dates: Record<'startDate' | 'endDate', DateTimeType>;
  id?: string;
  channelCode?: string;
  onDateChange?: (dates: Record<'startDate' | 'endDate', DateTimeType>) => void;
}

interface CustomizedLabelProps {
  x: number;
  y: number;
  payload: any;
}
const CustomizedAxisTick = (props: CustomizedLabelProps) => {
  const { x, y, payload } = props;
  return (
    <text x={x - 15} y={y + 4} dy={16} textAnchor="middle" fill="#666">
      {DateTimeParser(payload.value).format(DATE_FORMAT.MMM_DD)}
    </text>
  );
};

const SocialCampaignOverview: React.FC<ISocialCampaignPerformance> = props => {
  const { dates, channelCode, onDateChange } = props;
  const [activeNetworkFilter, setActiveNetworkFilter] = useState('totalImpressions');

  const socialService = useMemo(() => new UnifiedCampaignService(), []);
  const maxDateTime = useMemo(() => DateTimeParser(), []);
  const minDateTime = useMemo(() => DateTimeParser().subtract(1, 'year'), []);

  const {
    data: networkPerformanceData,
    isLoading,
    isValidating,
  } = useSWR(
    [
      'social-campaign-insights',
      dates.startDate?.format(DATE_FORMAT.DEFAULT),
      dates.endDate?.format(DATE_FORMAT.DEFAULT),
      channelCode ?? 'all',
    ],
    () => {
      return socialService.getUnifiedCampaignInsights({
        startDate: dates.startDate?.format(DATE_FORMAT.DEFAULT),
        endDate: dates.endDate?.format(DATE_FORMAT.DEFAULT),
        channelType: channelCode || undefined,
      });
    },
  );

  const performanceLoading = isLoading || isValidating;

  const performanceCards = SocialCampaignPerformanceHelper.getPerformanceCards(
    networkPerformanceData?.data?.offsiteCampaignInsights,
    {
      isLoading,
    },
  );
  const networkPerformance = networkPerformanceData?.data?.offsiteCampaignInsights;

  return (
    <div className={styles.performance_container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Overall Performance
        </Typography>
        {onDateChange && (
          <DateRangePicker
            value={dates}
            withTimezone
            onChange={value => {
              if (value.startDate && value.endDate) {
                onDateChange({
                  startDate: value.startDate as DateTimeType,
                  endDate: value.endDate as DateTimeType,
                });
              }
            }}
            calendarProps={{
              startDatePicker: {
                minDateTime,
                disableFuture: true,
              },
              endDatePicker: {
                maxDateTime,
                disableFuture: true,
              },
            }}
          />
        )}
      </div>
      <div className={styles.cards_container}>
        {performanceCards.map(({ key, ...item }) => (
          <PerformanceCard
            {...item}
            key={key}
            loading={performanceLoading}
            active={key === activeNetworkFilter}
            activeClass={key === activeNetworkFilter ? 'activeCard' : ''}
            onClick={() => setActiveNetworkFilter(key)}
          />
        ))}
      </div>
      {performanceLoading ? (
        <Skeleton variant="rectangular" animation="wave" height={273} />
      ) : (networkPerformance as any)?.[activeNetworkFilter]?.currentPeriodValues.length <= 0 ? (
        <div className={styles.no_data}>
          <Typography>No Data Found</Typography>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={273}>
          <AreaChart
            data={(networkPerformance as any)?.[activeNetworkFilter]?.currentPeriodValues}
            margin={{
              top: 10,
              right: 30,
              left: 0,
              bottom: 0,
            }}
          >
            <defs>
              <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="4.45%" stopColor="rgba(98, 122, 228, 0.4)" />
                <stop offset="70.89%" stopColor="rgba(255, 194, 133, 0.4)" />
              </linearGradient>
            </defs>
            <XAxis dataKey="timestamp" tick={CustomizedAxisTick} />
            <YAxis
              tickFormatter={(val: number, index: number) => {
                if (index === 0) return '';
                return numericHelper(val, { trimTo: 5, shorten: true, forceTrim: true });
              }}
            />
            <Tooltip formatter={(value: any, name: string) => [formatNumber(value), name]} />
            <Area type="monotone" dataKey="value" stroke="#8597EA" fill="url(#colorGradient)" />
          </AreaChart>
        </ResponsiveContainer>
      )}
      <div style={{ marginTop: '12px', textAlign: 'center' }}>
        <Typography variant="caption-medium" color={carterColors['text-600']}>
          Note: Metrics and trends shown above are specific to the selected channel tab. Switch tabs to view unified or
          channel-specific data.
        </Typography>
      </div>
    </div>
  );
};

export default SocialCampaignOverview;
