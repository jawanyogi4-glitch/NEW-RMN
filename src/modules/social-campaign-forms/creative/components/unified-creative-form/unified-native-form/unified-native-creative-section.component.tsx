import React from 'react';
import { AdSlotChannelData, Maybe } from 'types';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { useUnifiedDisplayPlacements } from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import UnifiedNativeForm from './unified-native-form.component';

export type UnifiedNativeCreativeSectionProps = {
  socialPlacements?: { channels?: Maybe<Array<Maybe<AdSlotChannelData>>> } | null;
};

const UnifiedNativeCreativeSection: React.FC<UnifiedNativeCreativeSectionProps> = ({ socialPlacements }) => {
  const { adItem } = useAdItemDetails();
  const { isEditMode } = useCreativeFormContext();

  const { channelGroups } = useUnifiedDisplayPlacements({
    channels: socialPlacements?.channels,
    adItem,
    isEditMode,
  });

  return <UnifiedNativeForm channelGroups={channelGroups} />;
};

export default UnifiedNativeCreativeSection;
