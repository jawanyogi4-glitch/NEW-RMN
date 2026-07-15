import React from 'react';
import { CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import { ChannelCode, DspChannel, UnifiedCampaign } from 'types';
import OptimizationControls, { OptimizationControlsState } from '../../common/optimization-controls.component';
import NoChangesPlaceholder from '../../common/no-changes-placeholder.component';
import styles from './budget-tab.module.scss';
import ChannelBudgetTabComponent from './channel-budget-tab.component';

interface IBudgetTabConfiguration {
  campaign?: UnifiedCampaign;
  filteringDSPChannelCode?: ChannelCode;
  campaignStartDate?: string;
  campaignEndDate?: string;
  controlsState?: OptimizationControlsState;
  onControlToggle?: (key: keyof OptimizationControlsState) => void;
}

const BudgetTabComponent = ({
  campaign,
  filteringDSPChannelCode,
  campaignStartDate,
  campaignEndDate,
  controlsState,
  onControlToggle,
}: IBudgetTabConfiguration) => {
  const dspChannels = (campaign?.dspChannels || []) as DspChannel[];
  const activeChannels = filteringDSPChannelCode
    ? dspChannels.filter(ch => ch.code === filteringDSPChannelCode)
    : dspChannels;
  const nestedTabs: CarterTabType[] = activeChannels.map(channel => ({
    title: channel.name,
    tabKey: channel.code,
    iconProps: {
      icon: <img src={channel.logoUrl} alt={channel.name} className={styles.img_container} />,
      horizontalAlign: 'left' as const,
      verticalAlign: 'center' as const,
    },
    component: ChannelBudgetTabComponent,
    additionalData: {
      socialCampaignId: campaign?.id ?? '',
      selectedChannel: channel.code,
      campaignStartDate,
      campaignEndDate,
    },
  }));
  return (
    <div className={styles.budget_tab_container}>
      {controlsState && onControlToggle && <OptimizationControls state={controlsState} onToggle={onControlToggle} />}
      {nestedTabs.length > 0 ? (
        <CarterTabs tabs={nestedTabs} noPadding variant="pill" />
      ) : (
        <NoChangesPlaceholder message="No reallocation opportunities detected at this time" withPadding />
      )}
    </div>
  );
};

export default BudgetTabComponent;
