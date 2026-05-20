import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { SspNetworkPerformanceResponse, SspPerformanceByIdQueryVariables } from 'types';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import SSPService from '@/services/yield/ssp-service';
import { DATE_FORMAT } from '@/common/constants';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { showAlert } from '@/redux/actions';
import { isDateRangeAllowed, numericHelper } from '@/common/helpers';

const getInitialDates = (timeZone?: string) => {
  const last7Days = new DateService().getDateRange('last_7_days', timeZone);
  return {
    fromDate: last7Days.startDate,
    toDate: last7Days.endDate,
  };
};

enum PerformanceTitle {
  eCPM = 'CPM',
  totalImpressions = 'Impressions',
  totalClicks = 'Clicks',
  ctr = 'Click-through Rate',
  adRevenue = 'Ad Revenue',
  overallAdSpend = 'Overall Ad Spend',
}
type PerformanceCardType = {
  key: string;
  title: string;
  value?: string;
  growthPercentage?: number;
  // icon: React.ReactNode;
};

export const getPerformanceCards = (
  performance?: SspNetworkPerformanceResponse,
  config: Partial<{ isLoading: boolean }> = {
    isLoading: false,
  },
): Array<PerformanceCardType> => {
  const { isLoading } = config;
  const cards: Array<PerformanceCardType> = [];

  if (isLoading) {
    return new Array(6).fill('skeleton').map((item, index) => ({ key: `${item}_${index}`, title: item }));
  }
  cards.push({
    key: 'eCPM',
    title: PerformanceTitle.eCPM,
    value: numericHelper(performance?.eCPM?.currentTotalValue ?? '', {
      append: '$',
      defaultValue: `${performance?.eCPM?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.eCPM?.trend ?? 0,
    // icon: <ImageElement src={DollarPositive} alt="dlr_ps" className={className} />,
  });
  cards.push({
    key: 'overallAdSpend',
    title: PerformanceTitle.overallAdSpend,
    value: numericHelper(performance?.overallAdSpend?.currentTotalValue ?? '', {
      defaultValue: `${performance?.overallAdSpend?.currentTotalValue ?? ''}`,
      append: '$',
      appendPosition: 'start',
    }),
    growthPercentage: performance?.overallAdSpend?.trend ?? 0,
    // icon: <ImageElement src={WalletNegative} alt="wallet_negative" className={className} />,
  });
  cards.push({
    key: 'totalImpressions',
    title: PerformanceTitle.totalImpressions,
    value: numericHelper(performance?.totalImpressions?.currentTotalValue ?? '', {
      defaultValue: `${performance?.totalImpressions?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.totalImpressions?.trend ?? 0,
    // icon: <ImageElement src={EyeWarning} alt="eye_warning" className={className} />,
  });

  cards.push({
    key: 'totalClicks',
    title: PerformanceTitle.totalClicks,
    value: numericHelper(performance?.totalClicks?.currentTotalValue ?? '', {
      defaultValue: `${performance?.totalClicks?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.totalClicks?.trend ?? 0,
    // icon: <ImageElement src={ArrowPositive} alt="arrow_positive" className={className} />,
  });
  cards.push({
    key: 'ctr',
    title: PerformanceTitle.ctr,
    value: numericHelper(performance?.ctr?.currentTotalValue ?? '', {
      defaultValue: `${performance?.ctr?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.ctr?.trend ?? 0,
    // icon: <ImageElement src={ArrowWarning} alt="arrow_warning" className={className} />,
  });

  return cards;
};

export const useSSPPerformanceHelper = (options: { sspId: string }) => {
  const { sspId } = options;
  const { timeZone } = useAccount();
  const sspService = useMemo(() => new SSPService(), []);
  const [activeNetworkFilter, setActiveNetworkFilter] = useState('eCPM');

  const [filters, setFilters] = useState<
    Omit<SspPerformanceByIdQueryVariables, 'filters'> & { filters: Record<'fromDate' | 'toDate', DateTimeType> }
  >({
    id: sspId,
    filters: getInitialDates(timeZone),
  });

  const datePickerConfigs = {
    value: { startDate: filters.filters?.fromDate, endDate: filters.filters?.toDate },
    withTimezone: true,
    timeZone,
    calendarProps: {
      startDatePicker: {
        views: ['year', 'day'] as any,
        format: DATE_FORMAT.MM_DD_YYYY,
        label: 'Start Date',
        maxDateTime: filters.filters?.toDate,
      },
      endDatePicker: {
        views: ['year', 'day'] as any,
        format: DATE_FORMAT.MM_DD_YYYY,
        label: 'End Date',
        disablePast: false,
        minDateTime: filters.filters?.fromDate,
        maxDateTime: DateTimeParser.tz(timeZone),
      },
    },
    onChange: ({ startDate, endDate }: any) => {
      if (!isDateRangeAllowed({ startDate, endDate })) {
        showAlert({
          title: 'Please note that the maximum allowed date difference is one year',
          variant: 'danger',
        });
        return;
      }
      setFilters(prev => ({
        ...prev,
        filters: {
          fromDate: DateTimeParser.tz(startDate, timeZone).startOf('day'),
          toDate: DateTimeParser.tz(endDate, timeZone).endOf('day'),
        },
      }));
    },
  };

  const { data, isLoading } = useSWR(sspId ? { key: 'ssp-performance-by-id', sspId, filters } : null, payload =>
    sspService.getSSPPerformanceById({
      ...payload.filters,
      filters: {
        ...payload.filters.filters,
        fromDate: payload.filters.filters.fromDate.format(DATE_FORMAT.DEFAULT_DATE_TIME),
        toDate: payload.filters.filters.toDate.format(DATE_FORMAT.DEFAULT_DATE_TIME),
      },
    }),
  );

  const performanceCards = getPerformanceCards(data?.sspPerformanceById as SspNetworkPerformanceResponse, {
    isLoading,
  });

  return {
    data,
    isLoading,
    cards: {
      list: performanceCards,
      isActive: (key: string) => key === activeNetworkFilter,
      handleClick: (key: string) => setActiveNetworkFilter(key),
    },
    chart: {
      data: (data?.sspPerformanceById as any)?.[activeNetworkFilter]?.currentPeriodValues ?? [],
    },
    helper: {
      datePickerConfigs,
    },
  };
};
