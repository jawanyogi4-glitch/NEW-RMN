import React, { useMemo, useCallback, useState } from 'react';
import { Badge, Button, carterColors, CarterTabs, CarterTabType, Typography } from 'shyftlabs-dsl';
import { RefreshCcwIcon } from 'lucide-react';
import useSWR, { useSWRConfig } from 'swr';
import { DspChannel } from 'types';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import { filterChannels } from '../helpers/channel-filter.helper';
import { ChannelFilter } from '../typings/social-integrations.types';
import styles from '../styles/social-integrations.module.scss';
import IntegratedChannels from './integration-channels.component';

const formatTimeAgo = (date: Date): string => {
  const diffMins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  const diffHours = Math.floor(diffMins / 60);
  return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
};

const SocialIntegrationsComponent = () => {
  const { currentTab, handleTabChange } = useTabChangeHelper();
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

  const { data: dspData, mutate: mutateDspChannels } = useSWR(
    { key: 'dsp-channels' },
    () =>
      dspChannelsService.getDSPChannels({
        page: 1,
        pageSize: 30,
        filters: {},
        sort: '+rank',
      }),
    {
      revalidateOnFocus: false,
      refreshInterval: 60000,
    },
  );

  const channels = useMemo(() => dspData?.content?.filter((c): c is DspChannel => c != null) ?? [], [dspData]);

  const countFor = (filter: ChannelFilter) => filterChannels(channels, filter).length;

  const tabLabel = (title: string, count: number, tabKey: string) => {
    const isActive = !currentTab ? tabKey === 'all' : currentTab === tabKey;
    return (
      <span className={styles.tab_label}>
        {title}

        <Badge
          label={String(count).padStart(2, '0')}
          variant="secondary"
          customStyle={{
            name: '',
            styles: `padding: 2px 8px; font-size: 12px; font-weight: 600; line-height: 16px; color: ${carterColors['brand-500']}`,
          }}
          backgroundColor={isActive ? undefined : carterColors['grey-100']}
        />
      </span>
    );
  };

  const tabs: CarterTabType[] = useMemo(() => {
    const getAdditionalTabData = (filter: ChannelFilter, overrides = {}) => ({
      channels: filterChannels(channels, filter),
      mutateDspChannels,
      ...overrides,
    });

    return [
      {
        tabKey: 'all',
        title: tabLabel('All', countFor('all'), 'all'),
        component: IntegratedChannels,
        additionalData: getAdditionalTabData('all'),
      },
      {
        tabKey: 'social',
        title: tabLabel('Socials', countFor('social'), 'social'),
        component: IntegratedChannels,
        additionalData: getAdditionalTabData('social', {
          showDsp: false,
          showOnsite: false,
          showDirectInventory: false,
        }),
      },
      {
        tabKey: 'dsp',
        title: tabLabel('DSPs', countFor('dsp'), 'dsp'),
        component: IntegratedChannels,
        additionalData: getAdditionalTabData('dsp', {
          showSocial: false,
          showOnsite: false,
          showDirectInventory: false,
        }),
      },
      {
        tabKey: 'onsite',
        title: tabLabel('Onsite', countFor('onsite'), 'onsite'),
        component: IntegratedChannels,
        additionalData: getAdditionalTabData('onsite', {
          showDsp: false,
          showSocial: false,
          showDirectInventory: false,
        }),
      },
      {
        tabKey: 'direct-inventory',
        title: tabLabel('Direct Inventory', countFor('direct-inventory'), 'direct-inventory'),
        component: IntegratedChannels,
        additionalData: getAdditionalTabData('direct-inventory', {
          showDsp: false,
          showSocial: false,
          showOnsite: false,
        }),
      },
      {
        tabKey: 'active',
        title: tabLabel('Active', countFor('active'), 'active'),
        component: IntegratedChannels,
        additionalData: getAdditionalTabData('active'),
      },
      {
        tabKey: 'available',
        title: tabLabel('Available', countFor('available'), 'available'),
        component: IntegratedChannels,
        additionalData: getAdditionalTabData('available'),
      },
      {
        tabKey: 'coming-soon',
        title: tabLabel('Coming soon', countFor('coming-soon'), 'coming-soon'),
        component: IntegratedChannels,
        additionalData: getAdditionalTabData('coming-soon'),
      },
    ];
  }, [channels, mutateDspChannels, currentTab]);

  return (
    <>
      <div className={styles.integration_header_container}>
        <div className={styles.header_left_container}>
          <Typography variant="body-medium" color={carterColors['brand-600']}>
            Integrations
          </Typography>
          <Typography variant="display-bold" color={carterColors['brand-600']}>
            Connected Channels & Active Seats
          </Typography>
          <Typography variant="body-medium" color={carterColors['text-600']}>
            Check your connected partners & their status.
          </Typography>
        </div>
        <div className={styles.header_right_container}>
          <Typography variant="body-medium" color={carterColors['text-500']}>
            Last Sync: {lastSyncTime ? formatTimeAgo(lastSyncTime) : '--'}
          </Typography>
          <Button
            label="Re-sync all"
            size="small"
            icon={<RefreshCcwIcon />}
            iconPosition="left"
            onClick={handleResync}
          />
        </div>
      </div>
      <div className={styles.integration_body_container}>
        <CarterTabs
          tabs={tabs}
          noPadding
          variant="round"
          onChange={tab => tab !== 'loading' && handleTabChange(tab)}
          activeTab={currentTab}
        />
      </div>
    </>
  );
};

export default SocialIntegrationsComponent;
