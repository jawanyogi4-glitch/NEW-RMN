import React from 'react';
import { Info } from 'lucide-react';
import { carterColors, CarterTabs, CarterTabType, Typography } from 'shyftlabs-dsl';
import { ChannelCode, DspChannel, UnifiedCampaign } from 'types';
import OptimizationControls, { OptimizationControlsState } from '../../common/optimization-controls.component';
import NoChangesPlaceholder from '../../common/no-changes-placeholder.component';
import styles from './need-attention-tab.module.scss';
import ChannelTabComponent from './channel-tab.component';

interface INeedsAttentionTabConfiguration {
  campaign?: UnifiedCampaign;
  filteringDSPChannelCode?: ChannelCode;
  campaignStartDate?: string;
  campaignEndDate?: string;
  controlsState?: OptimizationControlsState;
  onControlToggle?: (key: keyof OptimizationControlsState) => void;
}

const NeedsAttentionTabComponent = ({
  campaign,
  filteringDSPChannelCode,
  campaignStartDate,
  campaignEndDate,
  controlsState,
  onControlToggle,
}: INeedsAttentionTabConfiguration) => {
  const dspChannels = (campaign?.dspChannels || []) as DspChannel[];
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
    <div className={styles.need_attention_container}>
      <div className={styles.info_container}>
        <Info size={14} color={carterColors['brand-600']} style={{ flexShrink: 0, marginTop: 2 }} />
        <Typography variant="caption-medium" color={carterColors['text-700']}>
          All ad items and creatives are benchmarked against global placement benchmarks (channel-level CTR, CPM, ROAS,
          CPC, and Win Rate targets) and current live performance. Underperforming items are flagged where actual
          metrics deviate beyond threshold from both benchmarks.
        </Typography>
      </div>
      {controlsState && onControlToggle && <OptimizationControls state={controlsState} onToggle={onControlToggle} />}
      {nestedTabs.length > 0 ? (
        <CarterTabs tabs={nestedTabs} noPadding variant="pill" />
      ) : (
        <NoChangesPlaceholder message="No New Recommendations. Your campaigns are performing optimally." withPadding />
      )}
    </div>
  );
};

export default NeedsAttentionTabComponent;
