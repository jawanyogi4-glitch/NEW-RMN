import React, { useEffect, useState } from 'react';
import { ButtonGroup, Typography, carterColors } from 'shyftlabs-dsl';
import { UnifiedAdItem, UnifiedCampaign } from 'types';
import Image from 'next/image';
import styles from './styles/targeting-performance-tab-common.module.scss';
import DeviceTabComponent from './tabs/device-tab.component';
import BrowserTabComponent from './tabs/browser-tab.component';
import GeoTabComponent from './tabs/geo-tab.component';
import PlacementTabComponent from './tabs/placement-tab.component';
import AudienceTabComponent from './tabs/audience-tab.component';

interface ITargetingPerformanceTabConfiguration {
  campaignAdItemID?: string;
  campaignAdItem?: UnifiedCampaign | UnifiedAdItem;
  activeFlow: string;
}

const TargetingPerformanceTabCommonComponent: React.FC<ITargetingPerformanceTabConfiguration> = ({
  campaignAdItemID,
  campaignAdItem,
  activeFlow,
}) => {
  const [currentTab, setCurrentTab] = useState<string>('Device');

  const dspChannels =
    campaignAdItem && 'dspChannels' in campaignAdItem
      ? campaignAdItem.dspChannels
      : campaignAdItem && 'adAccounts' in campaignAdItem
      ? campaignAdItem.adAccounts
      : undefined;
  const [filteringDSPChannelCode, setFilteringDSPChannelCode] = useState<string | undefined>(
    dspChannels?.[0]
      ? 'code' in dspChannels[0]
        ? dspChannels[0].code || undefined
        : dspChannels[0].dspCode || undefined
      : undefined,
  );
  useEffect(() => {
    if (!filteringDSPChannelCode && dspChannels?.[0]) {
      const channelCode =
        'code' in dspChannels[0]
          ? dspChannels[0].code
          : 'dspCode' in dspChannels[0]
          ? dspChannels[0].dspCode
          : undefined;
      if (channelCode) {
        setFilteringDSPChannelCode(channelCode);
      }
    }
  }, [campaignAdItem, dspChannels]);

  const tabs = [
    {
      label: 'Device',
      component: DeviceTabComponent,
    },
    {
      label: 'OS/ Browser',
      component: BrowserTabComponent,
    },
    {
      label: 'Geo',
      component: GeoTabComponent,
    },
    {
      label: 'Placement',
      component: PlacementTabComponent,
    },
    {
      label: 'Audience',
      component: AudienceTabComponent,
    },
  ];
  const ActiveComponent = tabs.find(tab => tab.label === currentTab)?.component || tabs[0].component;

  return (
    <div className={styles.targeting_performance_container}>
      <div className={styles.targeting_performance_header}>
        <Typography variant="subtitle-semibold" color={carterColors['text-900']}>
          Targeting Performance
        </Typography>
        <div className={styles.filter_tabs}>
          <ButtonGroup
            initialActive={currentTab}
            buttons={tabs}
            onClick={(label: string) => {
              setCurrentTab(label);
            }}
          />
        </div>
      </div>
      <div className={styles.targeting_performance_channel_filter}>
        <div className={styles.targeting_performance_filter_label}>
          <Typography variant="body-regular" color={carterColors['text-800']}>
            Filter Page by Channel
          </Typography>
        </div>

        <div className={styles.targeting_performance_channel_icons}>
          {dspChannels && dspChannels?.length > 0
            ? dspChannels?.map((data, index) => {
                const channelCode =
                  data && 'code' in data ? data.code : data && 'dspCode' in data ? data.dspCode : undefined;
                const isActive = filteringDSPChannelCode === channelCode;
                return (
                  <div
                    key={index}
                    onClick={() => channelCode && setFilteringDSPChannelCode(channelCode)}
                    className={styles.targeting_performance_channel_btn}
                    data-active={isActive}
                  >
                    <Image
                      alt="brand_logos"
                      src={data?.logoUrl ?? ''}
                      objectFit="contain"
                      width={24}
                      height={24}
                      className={styles.targeting_performance_channel_icon}
                      data-active={isActive}
                    />
                    <div className={styles.targeting_performance_channel_active_dot} data-active={isActive} />
                  </div>
                );
              })
            : '--'}
        </div>
      </div>
      <ActiveComponent
        socialCampaignAdItemId={campaignAdItemID ?? ''}
        filteringDSPChannelCode={filteringDSPChannelCode as any}
        activeFlow={activeFlow}
      />
    </div>
  );
};

export default TargetingPerformanceTabCommonComponent;
