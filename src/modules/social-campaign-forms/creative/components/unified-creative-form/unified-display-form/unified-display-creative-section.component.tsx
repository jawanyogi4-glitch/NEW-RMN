import { useFormikContext } from 'formik';
import { AdSlotChannelData, Maybe } from 'types';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { useUnifiedDisplayPlacementState } from '@/modules/social-campaign-forms/creative/hooks/use-unified-display-placement-state.hook';
import CreativeMissingAssets from '../common/creative-missing-assets/creative-missing-assets.component';
import CreativeTrackingSectionComponent from '../common/creative-tracking-section/creative-tracking-section.component';
import UnifiedDisplayForm from './unified-display-form.component';

export type UnifiedDisplayCreativeSectionProps = {
  socialPlacements?: { channels?: Maybe<Array<Maybe<AdSlotChannelData>>> } | null;
};

const UnifiedDisplayCreativeSection: React.FC<UnifiedDisplayCreativeSectionProps> = ({ socialPlacements }) => {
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
      <UnifiedDisplayForm channelGroups={channelGroups} />
      <CreativeTrackingSectionComponent />
      <CreativeMissingAssets missingPlacements={missingPlacements} />
    </>
  );
};

export default UnifiedDisplayCreativeSection;
