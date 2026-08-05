import { ReactNode, useMemo, useState } from 'react';
import { Grid } from '@mui/material';
import { carterColors, CarterDateRangePicker, Typography } from 'shyftlabs-dsl';
import { DateOrTimeView } from '@mui/x-date-pickers';
import useSWR from 'swr';
import {
  YieldGroupAdvertisersPerformance,
  YieldGroupPerformance,
  YieldInventoryAdTagPerformance,
  YieldSspPerformance,
} from 'types';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import PageHeader from '@/components/page-header/page-header.component';
import useAccount from '@/contexts/account/account-data.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import DateService from '@/services/date-service/date.service';
import YieldService from '@/services/yield/yield.service';
import { datePickerView, DATE_FORMAT } from '@/common/constants';
import { DATE_PICKER_CUSTOM_STYLE } from '@/components/date-range-filter/DateRangeFilter.component';
import InventoryYieldLevel from './components/inventory-level/inventory-level.component';
import TopYieldPartners from './components/top-perfroming-partners/top-performing-partners.compoennt';
import TopYieldAdvertisers from './components/top-performing-advertisers/top-performing-advertisers.component';
import YieldPerformance from './components/yield-performance/yield-performance.component';
import styles from './yield-management.module.scss';
import { YieldHelper } from './yield-helpers/yield-helpers.helper';
import { YieldDashboardOverview } from './yield-helpers/yield.interface';

const YieldContainer = () => {
  const { timeZone, account } = useAccount();
  const { pickerMinDate } = useConfigs();
  const [activeOverview, setActiveOverview] = useState<any>('totalRequests');
  const yieldService = useMemo(() => new YieldService(), []);
  const [selectedDate, setSelectedDate] = useState<{
    startDate: DateTimeType;
    endDate: DateTimeType;
  }>({
    ...new DateService().getDateRange('last_7_days', timeZone),
  });

  const handleOverviewClick = (type: YieldDashboardOverview) => {
    setActiveOverview(type);
  };

  const { data, isLoading } = useSWR({ key: 'yield-summary', selectedDate }, () =>
    yieldService.getYieldDashboard({
      filters: {
        dashboardFromDate: selectedDate.startDate.format(DATE_FORMAT.DEFAULT),
        dashboardToDate: selectedDate.endDate.format(DATE_FORMAT.DEFAULT),
      },
    }),
  );

  const minimumStartDate = account?.createdAt ? DateTimeParser(account.createdAt) : DateTimeParser(pickerMinDate);

  return (
    <>
      <PageHeader title="Yield Management Overview" />
      <div className={styles.container}>
        <div className={styles.header_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Yield Performance
          </Typography>
          <CarterDateRangePicker
            value={{ startDate: selectedDate.startDate, endDate: selectedDate.endDate }}
            withTimezone
            timeZone={timeZone}
            className={styles.date_picker_container}
            calendarProps={{
              startDatePicker: {
                views: datePickerView.default as DateOrTimeView[],
                format: DATE_FORMAT.MM_DD_YYYY,
                className: styles.date_picker,
                sx: DATE_PICKER_CUSTOM_STYLE,
                label: 'Start Date',
                maxDateTime: selectedDate.endDate,
                minDateTime: minimumStartDate,
              },
              endDatePicker: {
                views: datePickerView.default as DateOrTimeView[],
                format: DATE_FORMAT.MM_DD_YYYY,
                className: styles.date_picker,
                sx: DATE_PICKER_CUSTOM_STYLE,
                label: 'End Date',
                disablePast: false,
                minDateTime: selectedDate.startDate,
                maxDateTime: DateTimeParser.tz(timeZone),
              },
            }}
            onChange={({ startDate, endDate }: any) => {
              if (!startDate || !endDate) {
                setSelectedDate({ ...new DateService().getDateRange('last_7_days', timeZone) });
              } else {
                setSelectedDate({
                  startDate,
                  endDate,
                });
              }
            }}
          />
        </div>
        <YieldPerformance
          params={{
            isLoading,
            activeItem: activeOverview,
            handleOverviewClick,
            performanceData: data?.dashboardYieldNetworkPerformance,
            selectedDate,
          }}
        />
        <Grid container className={styles.row_wrapper}>
          <TopYieldAdvertisers
            params={{
              isLoading,
              advertisers: data?.dashboardYieldGroupAdvertiserPerformance as YieldGroupAdvertisersPerformance[],
            }}
          />
        </Grid>
        <Grid container className={styles.row_wrapper}>
          <TopYieldPartners
            params={{
              isLoading,
              topSSP: data?.dashboardTopSSPs as YieldSspPerformance[],
              topYield: data?.dashboardTopYieldGroups as YieldGroupPerformance[],
            }}
          />
        </Grid>
        <Grid container className={styles.row_wrapper}>
          <InventoryYieldLevel
            params={{
              isLoading,
              inventory: data?.dashboardYieldGroupInventoryAdTagPerformance as YieldInventoryAdTagPerformance[],
            }}
          />
        </Grid>
      </div>
    </>
  );
};

YieldContainer.getLayout = (page: ReactNode) => {
  return <InternalLayout head={{ title: YieldHelper.title }}>{page}</InternalLayout>;
};
export default YieldContainer;
