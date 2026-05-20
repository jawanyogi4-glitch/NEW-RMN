import { carterColors, Typography, DataTable, PriorityFilters, Button } from 'shyftlabs-dsl';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { ChannelCode } from 'types';
import { DATE_FORMAT } from '@/common/constants';
import SocialDashboardService from '@/services/unified-dashboard/unified-dashboard.service';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { colors } from '@/lib/material-ui/theme';
import { getOffsiteCampaignPerformanceChannelColumns, SocialHelpers } from '../../helpers/social.helpers';
import { SocialCompProps } from '../../helpers/social';
import styles from './offsite-campaign-performance-channel.module.scss';

export const OffsiteCampaignPerformanceChannelComponent = ({
  compRef,
  byChannel = false,
  startDate,
  endDate,
  componentId = 'default', // Add unique identifier for each component instance
}: SocialCompProps & { compRef: (height: HTMLDivElement) => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isTop5, setIsTop5] = useState(true);
  const [channelCode, setChannelCode] = useState('');
  const [sortBy, setSortBy] = useState<string | undefined>(SocialHelpers.filters[0].value);
  const socialDashboardService = useMemo(() => new SocialDashboardService(), []);
  const dspService = useMemo(() => new DSPChannelsService(), []);

  const swrKey = useMemo(() => {
    if (byChannel && !channelCode) return null;

    return {
      key: `social-dashboard-top-performing-campaigns-${componentId}-${byChannel ? 'by-channel' : 'overall'}-${
        byChannel ? (channelCode ? channelCode : 'no-channel-selected') : 'overall'
      }`,
      startDate,
      endDate,
      channelCode,
      byChannel,
      componentId,
      sortBy,
      isTop5,
    };
  }, [componentId, byChannel, channelCode, startDate, endDate, sortBy, isTop5]);

  const {
    data: topPerformingCampaigns,
    isLoading: isLoadingTopPerformingCampaigns,
    isValidating: isValidatingTopPerformingCampaigns,
  } = useSWR(swrKey, (payload: any) => {
    const apiParams: any = {
      startDate: payload.startDate?.format(DATE_FORMAT.DEFAULT_DATE_TIME),
      endDate: payload.endDate?.format(DATE_FORMAT.DEFAULT_DATE_TIME),
      sortBy: payload.sortBy && `${payload.isTop5 ? '-' : '+'}${payload.sortBy}`,
      limit: 5,
      ...(byChannel && { channelCode: payload.channelCode }),
    };

    return socialDashboardService.TopPerformingCampaigns(apiParams, { silent: true });
  });

  const { data: socialChannels } = useSWR(
    {
      key: 'ad-accounts',
    },
    () => dspService.getSeats({ filters: { isActive: true } }, { silent: true }),
  );

  useLayoutEffect(() => {
    if (ref.current) {
      compRef(ref.current);
    }
  }, [ref, startDate, endDate]);

  const columns = getOffsiteCampaignPerformanceChannelColumns();
  const channelFilter = SocialHelpers.filters.filter(data => data.label !== 'Conversions');

  const channelOptions = useMemo(
    () =>
      Array.isArray(socialChannels)
        ? socialChannels.map(adAccount => ({
            label: adAccount?.channelName ?? '',
            value: adAccount?.channelCode,
          }))
        : [],
    [socialChannels],
  );

  useEffect(() => {
    setChannelCode(channelOptions[0]?.value ?? '');
  }, [channelOptions]);

  const initialSelectedChannel = channelCode ? channelOptions.find(item => item.value === channelCode) : undefined;

  const rowStyle = (item: any, index: number, cell: any): React.CSSProperties | undefined => {
    return cell?.column.id === sortBy?.toLowerCase()
      ? {
          borderBottom: `1px solid ${carterColors['grey-200']}`,
          background: colors.grey100,
          fontWeight: 600,
        }
      : {};
  };
  const rowHeaderStyle = (header: { column: { id: string } }): React.CSSProperties | undefined => {
    return header?.column.id === sortBy?.toLowerCase()
      ? {
          borderBottom: `1px solid ${carterColors['grey-300']}`,
          background: carterColors['grey-200'],
          fontWeight: 600,
        }
      : {};
  };
  return (
    <div ref={ref} className={styles.container}>
      <div className={styles.header_container}>
        <div style={{ flex: 1 }}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            {byChannel ? 'Channel - Campaign Performance' : 'Unified Campaign Performance'}
          </Typography>
        </div>
        <div className={styles.filters_container}>
          <div className={styles.button_group_container}>
            <Button
              label="Top 5"
              size="small"
              variant={isTop5 ? 'primary' : 'tertiary'}
              data-active={isTop5}
              onClick={() => setIsTop5(true)}
            />
            <Button
              label="Bottom 5"
              size="small"
              variant={!isTop5 ? 'primary' : 'tertiary'}
              data-active={!isTop5}
              onClick={() => setIsTop5(false)}
            />
          </div>
          {byChannel && (
            <PriorityFilters
              key={`filter-by-${channelCode}`}
              hideIcon
              mode="single"
              placeholder="Filter By"
              initialValue={initialSelectedChannel}
              options={channelOptions}
              onChange={value => setChannelCode(value?.value as ChannelCode)}
              testId="campaign-status-filter-by-button"
            />
          )}

          <PriorityFilters
            key={`sort-by-${sortBy}`}
            hideIcon
            mode="single"
            placeholder="Sort By"
            initialValue={sortBy ? channelFilter.find(f => f.value === sortBy) : undefined}
            options={channelFilter}
            onChange={value => setSortBy(value?.value as string)}
            testId="campaign-status-filter-button"
          />
        </div>
      </div>
      <DataTable
        loading={isValidatingTopPerformingCampaigns || isLoadingTopPerformingCampaigns}
        columns={columns as any}
        data={topPerformingCampaigns || []}
        fixedColumns={{ left: 1, right: 1 }}
        enableColumnHiding={false}
        hidePagination
        rowStyle={rowStyle}
        rowHeaderStyle={rowHeaderStyle}
      />
    </div>
  );
};
