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

const PERFORMANCE_CARD_KEYS = [
  'totalRequests',
  'fillRate',
  'totalImpressions',
  'bidsWon',
  'totalClicks',
  'eCPC',
  'totalResponses',
  'ctr',
  'overallAdSpend',
  'renderRate',
  'eCPM',
] as const;

type PerformanceCardKey = (typeof PERFORMANCE_CARD_KEYS)[number];

const getPerformanceTitle = (key: PerformanceCardKey): string => {
  switch (key) {
    case 'totalRequests':
      return 'Bid Requests';
    case 'totalResponses':
      return 'Bid Requests Received';
    case 'fillRate':
      return 'Fill Rate';
    case 'ctr':
      return 'CTR';
    case 'totalImpressions':
      return 'Impressions';
    case 'overallAdSpend':
      return 'Ad Spend';
    case 'totalClicks':
      return 'Clicks';
    case 'bidsWon':
      return 'Bids Won';
    case 'renderRate':
      return 'Render Rate';
    case 'eCPC':
      return 'eCPC';
    case 'eCPM':
      return 'eCPM';
    default:
      return '';
  }
};

const getPerformanceValue = (key: PerformanceCardKey, performance?: SspNetworkPerformanceResponse): string => {
  const metric = performance?.[key];
  const value = metric?.currentTotalValue;

  switch (key) {
    case 'totalRequests':
    case 'totalResponses':
    case 'bidsWon':
      return numericHelper(Number(value), { trimTo: 5 });
    case 'fillRate':
    case 'ctr':
    case 'renderRate':
      return numericHelper(Number(value), {
        append: '%',
        appendPosition: 'end',
        trimTo: 5,
      });
    case 'overallAdSpend':
      return numericHelper(value ?? '', { append: '$', trimTo: 5 });
    case 'eCPC':
    case 'eCPM':
      return numericHelper(value ?? '', { append: '$' });
    case 'totalImpressions':
    case 'totalClicks':
      return numericHelper(value ?? '');
    default:
      return numericHelper(value ?? '');
  }
};

export const getPerformanceCards = (
  performance?: SspNetworkPerformanceResponse,
): Array<{
  key: string;
  title: string;
  value?: string;
  growth: number;
}> => {
  return PERFORMANCE_CARD_KEYS.map(key => {
    const metric = performance?.[key];
    return {
      key,
      title: getPerformanceTitle(key),
      value: getPerformanceValue(key, performance),
      growth: metric?.trend ?? 0,
    };
  });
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

  const performanceCards = getPerformanceCards(data?.sspPerformanceById as SspNetworkPerformanceResponse);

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
