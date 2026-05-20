import React, { useMemo, useState } from 'react';
import { carterColors, DateRangeFilter, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { Skeleton } from '@mui/material';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DATE_FORMAT } from '@/common/constants';
import PerformanceCard from '@/modules/dashboard/components/common/performance-card.component';
import DateTimeParser from '@/lib/date-time-parser';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { formatNumber, numericHelper } from '@/common/helpers';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import styles from '../styles/social-campaigns.module.scss';
import { SocialCampaignPerformanceHelper } from '../helpers/campaign-performance.helper';

interface ISocialCampaignPerformance {
  title?: string;
  id?: string;
  channelCode?: string;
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
  const { channelCode } = props;
  const [activeNetworkFilter, setActiveNetworkFilter] = useState('totalImpressions');

  const socialService = useMemo(() => new UnifiedCampaignService(), []);
  const { timeZone } = useAccount();
  const dateService = useMemo(() => new DateService(), []);
  const last7Days = dateService.getDateRange('last_7_days', timeZone);
  const last30Days = dateService.getDateRange('last_30_days', timeZone);
  const [filterDates, setFilterDates] = useState({
    startDate: last7Days.startDate?.format(DATE_FORMAT.DEFAULT) ?? '',
    endDate: last7Days.endDate?.format(DATE_FORMAT.DEFAULT) ?? '',
  });
  const maxDateTime = useMemo(() => DateTimeParser(), []);
  const minDateTime = useMemo(() => DateTimeParser().subtract(1, 'year'), []);

  const {
    data: networkPerformanceData,
    isLoading,
    isValidating,
  } = useSWR(['social-campaign-insights', filterDates.startDate, filterDates.endDate, channelCode ?? 'all'], () => {
    return socialService.getUnifiedCampaignInsights(
      {
        startDate: filterDates.startDate,
        endDate: filterDates.endDate,
        channelType: channelCode || undefined,
      },
      { silent: true },
    );
  });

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
        <div>
          <DateRangeFilter
            label="Show data for"
            initialPreset="last_7_days"
            inceptionDate={last30Days.startDate?.format(DATE_FORMAT.DEFAULT)}
            timezone={timeZone}
            minDate={minDateTime?.format(DATE_FORMAT.DEFAULT)}
            maxDate={maxDateTime?.format(DATE_FORMAT.DEFAULT)}
            onChange={({ startDate, endDate }) => {
              setFilterDates({
                startDate: startDate ? startDate : '',
                endDate: endDate ? endDate : '',
              });
            }}
          />
        </div>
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
