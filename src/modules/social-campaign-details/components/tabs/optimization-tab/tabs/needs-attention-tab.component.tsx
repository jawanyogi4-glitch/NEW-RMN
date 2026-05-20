import React from 'react';
import { Info } from 'lucide-react';
import { carterColors, CarterTabs, CarterTabType, Typography } from 'shyftlabs-dsl';
import { AdAccount, ChannelCode, DspChannel, UnifiedCampaign } from 'types';
import styles from '../../../../styles/optimization-tab.module.scss';
import ChannelTabComponent from './channel-tab.component';

type ChannelType = DspChannel | AdAccount;

interface INeedsAttentionTabConfiguration {
  campaign?: UnifiedCampaign;
  filteringDSPChannelCode?: ChannelCode;
  campaignStartDate?: string;
  campaignEndDate?: string;
}

const NeedsAttentionTabComponent = ({
  campaign,
  filteringDSPChannelCode,
  campaignStartDate,
  campaignEndDate,
}: INeedsAttentionTabConfiguration) => {
  const channels = (campaign?.dspChannels || []) as ChannelType[];

  const dspChannels = (channels ?? []).filter(
    (channel): channel is DspChannel => '__typename' in channel && channel.__typename === 'DspChannel',
  );
  const activeChannels = filteringDSPChannelCode
    ? dspChannels.filter(ch => ch.code === filteringDSPChannelCode)
    : dspChannels;
  const nestedTabs: CarterTabType[] = activeChannels.map(channel => ({
    title: channel.name,
    tabKey: channel.code,
    iconProps: {
      icon: (
        <img
          src={channel.logoUrl}
          alt={channel.name}
          style={{ width: 16, height: 16, objectFit: 'contain', marginRight: 4 }}
        />
      ),
      horizontalAlign: 'left' as const,
      verticalAlign: 'center' as const,
    },
    component: ChannelTabComponent,
    additionalData: {
      socialCampaignId: campaign?.id ?? '',
      selectedChannel: channel.code,
      campaignStartDate,
      campaignEndDate,
    },
  }));
  return (
    <>
      <div className={styles.info_container}>
        <Info size={14} color={carterColors['brand-600']} style={{ flexShrink: 0, marginTop: 2 }} />
        <Typography variant="caption-medium" color={carterColors['text-700']}>
          All ad items and creatives are benchmarked against global placement benchmarks (channel-level CTR, CPM, ROAS,
          CPC, and Win Rate targets) and current live performance. Underperforming items are flagged where actual
          metrics deviate beyond threshold from both benchmarks.
        </Typography>
      </div>
      {nestedTabs.length > 0 && <CarterTabs tabs={nestedTabs} noPadding variant="pill" />}
    </>
  );
};

export default NeedsAttentionTabComponent;
