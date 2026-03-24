import React from 'react';
import { carterColors, CarterDateRangePicker, Typography } from 'shyftlabs-dsl';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import useAccount from '@/contexts/account/account-data.hook';
import YieldInfoSectionComponent from '@/modules/yield/components/yield-info-section/yield-info.component';
import { showAlert } from '@/redux/actions';
import { isDateRangeAllowed } from '@/common/helpers';
import { DATE_FORMAT } from '@/common/constants';
import DateTimeParser from '@/lib/date-time-parser';
import { useDashboardContext } from '@/modules/dashboard/context/dashboard.context';
import DashboardProvider from '@/modules/dashboard/context/dashboard.provider';
import styles from './yield-id-performance.module.scss';

const YieldIdPerformance: NextPageWithLayout = props => {
  const { id } = props as { id: string };
  const { timeZone, account } = useAccount();
  const { dates, setDates } = useDashboardContext();
  const minimumStartDate = account?.createdAt ? DateTimeParser(account.createdAt) : undefined;
  const datePickerProps = {
    value: { startDate: dates.startDate, endDate: dates.endDate },
    withTimezone: true,
    timeZone,
    calendarProps: {
      startDatePicker: {
        views: ['year', 'day'] as any,
        format: DATE_FORMAT.MM_DD_YYYY,
        label: 'Start Date',
        maxDateTime: dates.endDate,
        minDateTime: minimumStartDate,
      },
      endDatePicker: {
        views: ['year', 'day'] as any,
        format: DATE_FORMAT.MM_DD_YYYY,
        label: 'End Date',
        disablePast: false,
        minDateTime: dates.startDate,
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
      setDates({
        startDate: DateTimeParser.tz(startDate, timeZone).startOf('day'),
        endDate: DateTimeParser.tz(endDate, timeZone).endOf('day'),
      });
    },
  };

  return (
    <div className={styles.container}>
      <div className={styles.overall_performance_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Overall Performance
        </Typography>

        <CarterDateRangePicker {...datePickerProps} />
      </div>
      <div className={styles.info_section_wrap}>
        <YieldInfoSectionComponent id={id} dates={dates} />
      </div>
    </div>
  );
};

YieldIdPerformance.getLayout = page => {
  return (
    <InternalLayout head={{ title: 'Campaign' }}>
      <DashboardProvider>{page}</DashboardProvider>
    </InternalLayout>
  );
};

export default YieldIdPerformance;
