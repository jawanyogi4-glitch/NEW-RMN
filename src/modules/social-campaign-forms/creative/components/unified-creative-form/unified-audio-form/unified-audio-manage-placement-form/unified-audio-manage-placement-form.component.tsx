import { useFormikContext } from 'formik';
import { FileTextIcon as FileText } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { type UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import {
  type UnifiedDisplayChannelGroup,
  type UnifiedDisplayPlacementEntry,
} from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import UnifiedCreativePlacementSelection from '../../common/unified-creative-placement-selection/unified-creative-placement-selection.component';
import {
  applyAudioChannelPlacementToggle,
  applyAudioSinglePlacementToggle,
} from './unified-audio-manage-placement-form.helper';

export type UnifiedAudioManagePlacementFormProps = {
  channelGroups: UnifiedDisplayChannelGroup[];
};

function trimMainAudio(assetUrl: string | string[] | null | undefined): string {
  const s = Array.isArray(assetUrl) ? assetUrl[0] : assetUrl;
  return typeof s === 'string' && s.trim() ? s.trim() : '';
}

const UnifiedAudioManagePlacementForm = ({ channelGroups }: UnifiedAudioManagePlacementFormProps) => {
  const { values, setFieldValue } = useFormikContext<UnifiedCreativeFormInput>();
  const mainAudio = trimMainAudio(values.assetUrl);

  const onChannelToggle = (channelCode: string, checked?: boolean) => {
    setFieldValue(
      'placementAssets',
      applyAudioChannelPlacementToggle(channelGroups, channelCode, checked, values.placementAssets, mainAudio),
    );
  };

  const onPlacementCheck = (placement: UnifiedDisplayPlacementEntry, checked?: boolean) => {
    setFieldValue(
      'placementAssets',
      applyAudioSinglePlacementToggle(placement, checked, values.placementAssets, mainAudio),
    );
  };

  return (
    <FormCardLayout
      headerProps={{
        icon: <FileText />,
        title: 'Manage Placement',
        subTitle: 'Select placements for uploaded creative asset',
      }}
    >
      <UnifiedCreativePlacementSelection
        channelGroups={channelGroups}
        placementAssets={values.placementAssets ?? []}
        placementAssetThumbnailMode="audio"
        notesActionEnabled={false}
        onChannelToggle={onChannelToggle}
        onPlacementCheck={onPlacementCheck}
      />
    </FormCardLayout>
  );
};

export default UnifiedAudioManagePlacementForm;
