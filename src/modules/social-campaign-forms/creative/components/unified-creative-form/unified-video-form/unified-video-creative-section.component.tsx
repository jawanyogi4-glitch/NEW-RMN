import { useFormikContext } from 'formik';
import { AdSlotChannelData, Maybe } from 'types';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { useUnifiedDisplayPlacementState } from '@/modules/social-campaign-forms/creative/hooks/use-unified-display-placement-state.hook';
import CreativeMissingAssets from '../common/creative-missing-assets/creative-missing-assets.component';
import CreativeTrackingSectionComponent from '../common/creative-tracking-section/creative-tracking-section.component';
import UnifiedVideoForm from './unified-video-form.component';

export type UnifiedVideoCreativeSectionProps = {
  socialPlacements?: { channels?: Maybe<Array<Maybe<AdSlotChannelData>>> } | null;
};

const UnifiedVideoCreativeSection: React.FC<UnifiedVideoCreativeSectionProps> = ({ socialPlacements }) => {
  const { values } = useFormikContext<UnifiedCreativeFormInput>();
  const { adItem } = useAdItemDetails();
  const { isEditMode } = useCreativeFormContext();

  const { channelGroups, missingPlacements } = useUnifiedDisplayPlacementState({
    channels: socialPlacements?.channels,
    adItem,
    isEditMode,
    placementAssets: values?.placementAssets,
  });

  return (
    <>
      <UnifiedVideoForm channelGroups={channelGroups} />
      <CreativeTrackingSectionComponent />
      <CreativeMissingAssets missingPlacements={missingPlacements} assetKind="video" />
    </>
  );
};

export default UnifiedVideoCreativeSection;
