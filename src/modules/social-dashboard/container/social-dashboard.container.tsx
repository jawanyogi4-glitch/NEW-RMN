import { useMemo, useState } from 'react';
import { Button, CarterDateRangePicker, PriorityFilters } from 'shyftlabs-dsl';
import useSWR from 'swr';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import PageHeader from '@/components/page-header/page-header.component';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import { DATE_FORMAT } from '@/common/constants';
import DateTimeParser from '@/lib/date-time-parser';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { isDateRangeAllowed } from '@/common/helpers';
import { showAlert } from '@/redux/actions';
import { ClickAwayListener, Popper, useMediaQuery } from '@/lib/material-ui';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { useSocialCampaignForDropdown } from '@/contexts/social-campaigns/campaigns.hook';
import SocialDashboardProvider from '../context/social-dashboard.provider';
import styles from '../../dashboard/styles/dashboard.module.scss';
import { useSocialDashboardContext } from '../context/social-dashboard.context';
import SocialDashboardComponent from '../component/social-dashboard.component';

const SocialDashboard: NextPageWithLayout = () => {
  const { pickerMinDate } = useConfigs();
  const isMobile = useMediaQuery(`(min-width: 320px) and (max-width: 767px)`);
  const [dateFilter, setDateFilter] = useState<'custom' | '7' | '30'>('7');
  const [channelList, setChannelList] = useState([]);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const dateService = useMemo(() => new DateService(), []);
  const { timeZone, account } = useAccount();
  const { dates, setDates, channelFilter, setChannelFilter, campaign, setCampaign } = useSocialDashboardContext();

  const handleDateFilterClick = (dateRange: '7' | '30') => {
    if (dateFilter !== dateRange) {
      if (dateRange === '7') {
        setDates(dateService.getDateRange('last_7_days', timeZone));
        setDateFilter('7');
        return;
      }
      if (dateRange === '30') {
        setDates(dateService.getDateRange('last_30_days', timeZone));
        setDateFilter('30');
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
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);
  useSWR(
    { key: 'dsp-channels' },
    () =>
      dspChannelsService.getDSPChannels(
        {
          page: 1,
          pageSize: 20,
          filters: {},
          sort: '',
        },
        { silent: true },
      ),
    {
      onSuccess: res => {
        const content = res?.content;
        if (content?.length) {
          const channelList = content.map(item => ({
            label: item?.name,
            value: item?.code as string,
            id: item?.code as string,
          }));
          setChannelList(channelList as any);
        }
      },
    },
  );
  const {
    campaignList: campaignList,
    isLoading: isLoading,
    handleScroll: handleScroll,
    handleSearch: handleSearch,
  }: {
    campaignList: any;
    isLoading: boolean;
    handleScroll: () => void;
    handleSearch: () => void;
  } = useSocialCampaignForDropdown();
  return (
    <div className={styles.container}>
      <PageHeader
        title="Unified Dashboard"
        data-testid="dashboard-header"
        ActionComponent={() => {
          if (isMobile) {
            return (
              <Button
                label="Date Filter"
                size="small"
                variant="text-only"
                onClick={({ currentTarget }) => setAnchorEl(currentTarget)}
              />
            );
          }
          return (
            <div className={styles.actions_container}>
              <PriorityFilters
                placeholder="All Campaigns"
                initialValue={campaign}
                loading={isLoading}
                mode="multiple"
                hideIcon
                options={campaignList}
                onSearch={handleSearch}
                onScroll={handleScroll}
                onChange={value => setCampaign(value)}
              />
              <PriorityFilters
                mode="single"
                hideIcon
                placeholder="Channel"
                initialValue={channelFilter}
                options={channelList}
                onChange={value => setChannelFilter(value)}
              />
              {dateFilter !== 'custom' ? (
                <Button
                  label="Custom"
                  size="small"
                  variant="text-only"
                  onClick={() => {
                    setDateFilter('custom');
                  }}
                />
              ) : (
                <CarterDateRangePicker {...datePickerProps} />
              )}
              <div className={styles.button_group_container}>
                <Button
                  label="Last 7 Days"
                  size="small"
                  variant={dateFilter === '7' ? 'primary' : 'tertiary'}
                  data-active={dateFilter === '7'}
                  onClick={() => handleDateFilterClick('7')}
                />
                <Button
                  label="Last 30 Days"
                  size="small"
                  variant={dateFilter === '30' ? 'primary' : 'tertiary'}
                  data-active={dateFilter === '30'}
                  onClick={() => handleDateFilterClick('30')}
                />
              </div>
            </div>
          );
        }}
      />

      <Popper open={!!anchorEl} anchorEl={anchorEl} sx={{ zIndex: 102 }}>
        <ClickAwayListener onClickAway={() => setAnchorEl(null)}>
          <div className={styles.pop_over}>
            <div className={styles.button_group_container}>
              <Button
                data-active={dateFilter === 'custom'}
                variant={dateFilter === 'custom' ? 'primary' : 'tertiary'}
                size="small"
                onClick={() => {
                  setDateFilter('custom');
                }}
                label="Custom"
              />
              <Button
                data-active={dateFilter === '7'}
                variant={dateFilter === '7' ? 'primary' : 'tertiary'}
                size="small"
                onClick={() => {
                  handleDateFilterClick('7');
                }}
                label="Last 7 Days"
              />
              <Button
                data-active={dateFilter === '30'}
                variant={dateFilter === '30' ? 'primary' : 'tertiary'}
                size="small"
                onClick={() => {
                  handleDateFilterClick('30');
                }}
                label="Last 30 Days"
              />
            </div>
            <CarterDateRangePicker {...datePickerProps} disabled={dateFilter !== 'custom'} />
            <Button label="Close" size="small" variant="secondary" onClick={() => setAnchorEl(null)} />
          </div>
        </ClickAwayListener>
      </Popper>
      <SocialDashboardComponent />
    </div>
  );
};

SocialDashboard.getLayout = page => {
  return (
    <InternalLayout head={{ title: 'Unified Dashboard' }}>
      <SocialDashboardProvider>{page}</SocialDashboardProvider>
    </InternalLayout>
  );
};

export default SocialDashboard;
