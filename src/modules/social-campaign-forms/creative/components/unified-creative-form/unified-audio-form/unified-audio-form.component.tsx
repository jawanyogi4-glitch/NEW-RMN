import { useFormikContext } from 'formik';
import { AdSlotChannelData, Maybe } from 'types';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { useUnifiedAudioPlacementState } from '@/modules/social-campaign-forms/creative/hooks/use-unified-audio-placement-state.hook';
import CreativeMissingAssets from '../common/creative-missing-assets/creative-missing-assets.component';
import CreativeTrackingSectionComponent from '../common/creative-tracking-section/creative-tracking-section.component';
import UnifiedAudioManagePlacementForm from './unified-audio-manage-placement-form/unified-audio-manage-placement-form.component';
import UnifiedAudioUploadForm from './unified-audio-upload-form/unified-audio-upload-form.component';

export type UnifiedAudioFormProps = {
  socialPlacements?: { channels?: Maybe<Array<Maybe<AdSlotChannelData>>> } | null;
};

const UnifiedAudioForm = ({ socialPlacements }: UnifiedAudioFormProps) => {
  const { adItem } = useAdItemDetails();
  const { isEditMode } = useCreativeFormContext();
  const { values } = useFormikContext<UnifiedCreativeFormInput>();

  const { channelGroups, missingPlacements } = useUnifiedAudioPlacementState({
    channels: socialPlacements?.channels,
    adItem,
    isEditMode,
    placementAssets: values.placementAssets,
  });

  return (
    <>
      <UnifiedAudioUploadForm channelGroups={channelGroups} />
      <UnifiedAudioManagePlacementForm channelGroups={channelGroups} />
      <CreativeTrackingSectionComponent />
      <CreativeMissingAssets missingPlacements={missingPlacements} assetKind="audio" />
    </>
  );
};

export default UnifiedAudioForm;
