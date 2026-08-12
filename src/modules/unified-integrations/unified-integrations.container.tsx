import React, { useCallback, useMemo, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { DspChannel, EnumChannelStatus } from 'types';
import { Badge, Button, carterColors, defineTabs, PageHeader, Tabs, Typography } from 'carter-dsl';
import { NextPageWithLayout } from '@/types/common';
import { RefreshCcwIcon } from '@/lib/icons';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import styles from './unified-integrations.module.scss';
import { ChannelFilter } from './helper/unified-integrations.types';
import { filterChannels, formatTimeAgo } from './helper/channel-filter.helper';
import IntegratedChannels from './components/integration-channels/integration-channels.component';

const UnifiedIntegrations: NextPageWithLayout = () => {
  const { currentTab, handleTabChange } = useTabChangeHelper({ defaultTab: 'all' });
  const { mutate } = useSWRConfig();
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());

  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const handleResync = useCallback(async () => {
    await Promise.all([
      mutate((key: { key: string }) => key?.key === 'dsp-channels'),
      mutate((key: { key: string }) => key?.key === 'seats'),
    ]);
    setLastSyncTime(new Date());
  }, [mutate]);

  const {
    data: dspData,
    mutate: mutateDspChannels,
    isLoading: isChannelsLoading,
  } = useSWR(
    { key: 'dsp-channels' },
    () =>
      dspChannelsService.getDSPChannels(
        {
          page: 1,
          pageSize: 30,
          filters: {
            statuses: [EnumChannelStatus.Active, EnumChannelStatus.Planned],
          },
          sort: '+rank',
        },
        { silent: true },
      ),
    {
      revalidateOnFocus: false,
      refreshInterval: 60000,
    },
  );

  const channels = (dspData?.content as Array<DspChannel>) ?? [];

  const countFor = (filter: ChannelFilter) => filterChannels(channels, filter).length;

  const tabLabel = (title: string, count: number) => (
    <span className={styles.tab_label}>
      {title}
      <Badge status="brand" emphasis="subtle" size="small">
        {String(count).padStart(2, '0')}
      </Badge>
    </span>
  );

  const tabs = useMemo(() => {
    const buildContentProps = (filter: ChannelFilter, overrides = {}) => ({
      channels: filterChannels(channels, filter),
      mutateDspChannels,
      lastSyncedAt: lastSyncTime,
      isChannelsLoading,
      ...overrides,
    });

    return defineTabs([
      {
        label: tabLabel('All', countFor('all')),
        value: 'all',
        content: IntegratedChannels,
        contentProps: buildContentProps('all'),
      },
      {
        label: tabLabel('Social', countFor('social')),
        value: 'social',
        content: IntegratedChannels,
        contentProps: buildContentProps('social', {
          showDsp: false,
          showOnsite: false,
          showDirectInventory: false,
        }),
      },
      {
        label: tabLabel('DSP', countFor('dsp')),
        value: 'dsp',
        content: IntegratedChannels,
        contentProps: buildContentProps('dsp', {
          showSocial: false,
          showOnsite: false,
          showDirectInventory: false,
        }),
      },
      {
        label: tabLabel('Onsite', countFor('onsite')),
        value: 'onsite',
        content: IntegratedChannels,
        contentProps: buildContentProps('onsite', {
          showDsp: false,
          showSocial: false,
          showDirectInventory: false,
        }),
      },
      {
        label: tabLabel('Inventory', countFor('direct-inventory')),
        value: 'direct-inventory',
        content: IntegratedChannels,
        contentProps: buildContentProps('direct-inventory', {
          showDsp: false,
          showSocial: false,
          showOnsite: false,
        }),
      },
      {
        label: tabLabel('Active', countFor('active')),
        value: 'active',
        content: IntegratedChannels,
        contentProps: buildContentProps('active'),
      },
      {
        label: tabLabel('Coming soon', countFor('coming-soon')),
        value: 'coming-soon',
        content: IntegratedChannels,
        contentProps: buildContentProps('coming-soon'),
      },
    ]);
  }, [channels, mutateDspChannels, lastSyncTime, isChannelsLoading]);

  return (
    <div className={styles.container}>
      <PageHeader
        sticky
        title="Connected Channels & Active Seats"
        description="Check your connected partners & their status."
        actions={
          <div className={styles.header_actions}>
            <Typography variant="body-medium" color={carterColors['text-tertiary']}>
              Last sync: {lastSyncTime ? formatTimeAgo(lastSyncTime) : '--'}
            </Typography>
            <Button variant="primary" size="small" startIcon={<RefreshCcwIcon />} onClick={handleResync}>
              Re-sync all
            </Button>
          </div>
        }
      />
      <Tabs tabs={tabs} activeTab={currentTab} onTabChange={handleTabChange} />
    </div>
  );
};

UnifiedIntegrations.getLayout = page => {
  return <InternalLayout head={{ title: 'Unified Integrations' }}>{page}</InternalLayout>;
};

export default UnifiedIntegrations;
