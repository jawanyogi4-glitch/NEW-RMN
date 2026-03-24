import { useRouter } from 'next/router';
import { useMemo, useState } from 'react';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import { useMediaQuery } from '@/lib/material-ui';
import DateService from '@/services/date-service/date.service';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import { isDateRangeAllowed } from '@/common/helpers';
import { showAlert } from '@/redux/actions';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { useDashboardContext } from '../context/dashboard.context';

enum DashboardType {
  RMN = 'RMN',
  OFFSITE = 'OFFSITE',
}

enum DASHBOARD_TYPE_ENUM {
  ON_SITE_DASHBOARD = 'On-site Dashboard',
  OFF_SITE_DASHBOARD = 'Off-site Dashboard',
}

export enum DATE_RANGE_ENUM {
  CUSTOM = 'Custom',
  LAST_7_DAYS = 'Last 7 Days',
  LAST_30_DAYS = 'Last 30 Days',
}

export const useDashboardHelper = () => {
  const router = useRouter();
  const { hasNoAccess: hasNoSocialAccess } = useSocialCampaignPermission();
  const { pickerMinDate } = useConfigs();
  const { enableSocialCampaign } = useFeatureFlag();
  const isMobile = useMediaQuery(`(min-width: 320px) and (max-width: 767px)`);
  const [dateFilter, setDateFilter] = useState<DATE_RANGE_ENUM>(DATE_RANGE_ENUM.LAST_7_DAYS);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const dateService = useMemo(() => new DateService(), []);
  const { timeZone, account } = useAccount();
  const { dates, setDates } = useDashboardContext();
  const isSocialDashboardEnabled = !hasNoSocialAccess && enableSocialCampaign;

  const { platformScope } = useAccountFeatures();

  // Get dashboard type from URL query parameter
  const dashboardType =
    platformScope.both && router.query.type
      ? (router.query.type as DashboardType)
      : platformScope.onsite
      ? DashboardType.RMN
      : DashboardType.OFFSITE;

  const handleDashboardTypeChange = (selected: string) => {
    const type = selected === DASHBOARD_TYPE_ENUM.ON_SITE_DASHBOARD ? DashboardType.RMN : DashboardType.OFFSITE;
    router.push({
      pathname: router.pathname,
      query: { ...router.query, type },
    });
  };

  const handleDateChange = (dateRange: string) => {
    if (dateFilter !== dateRange) {
      if (dateRange === DATE_RANGE_ENUM.CUSTOM) {
        setDateFilter(dateRange);
        return;
      }
      if (dateRange === DATE_RANGE_ENUM.LAST_7_DAYS) {
        setDates(dateService.getDateRange('last_7_days', timeZone));
        setDateFilter(dateRange);
        return;
      }
      if (dateRange === DATE_RANGE_ENUM.LAST_30_DAYS) {
        setDates(dateService.getDateRange('last_30_days', timeZone));
        setDateFilter(dateRange);
      }
    }
  };

  const minimumStartDate = account?.createdAt ? DateTimeParser(account.createdAt) : DateTimeParser(pickerMinDate);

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
    onChange: ({ startDate, endDate }: Record<'startDate' | 'endDate', DateTimeType>) => {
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

  const isRMNDashboard = dashboardType === DashboardType.RMN;
  const isOffsiteDashboard = dashboardType === DashboardType.OFFSITE;

  return {
    dashboard: {
      active: isRMNDashboard ? DASHBOARD_TYPE_ENUM.ON_SITE_DASHBOARD : DASHBOARD_TYPE_ENUM.OFF_SITE_DASHBOARD,
      handleToggle: handleDashboardTypeChange,
      options: [{ label: DASHBOARD_TYPE_ENUM.ON_SITE_DASHBOARD }, { label: DASHBOARD_TYPE_ENUM.OFF_SITE_DASHBOARD }],
    },
    dateHandler: {
      activeFilterType: dateFilter,
      pickerProps: datePickerProps,
      rangeOptions: {
        mobile: [{ label: 'Custom' }, { label: DATE_RANGE_ENUM.LAST_7_DAYS }, { label: DATE_RANGE_ENUM.LAST_30_DAYS }],
        desktop: [{ label: DATE_RANGE_ENUM.LAST_7_DAYS }, { label: DATE_RANGE_ENUM.LAST_30_DAYS }],
      },
      handleDateChange,
    },
    anchorHandler: {
      element: anchorEl,
      setElement: setAnchorEl,
    },
    isMobile,
    isSocialDashboardEnabled,
    isRMNDashboard,
    isOffsiteDashboard,
  };
};
