import { carterColors, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { TargetIcon } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import CampaignObjectivePicker from '@/modules/social-campaign-forms/common/campaign-objective-picker/campaign-objective-picker.component';
import { useCampaignObjectives } from '@/modules/social-campaign-forms/helpers/use-campaign-field-options.hook';
import { UnifiedCampaignFormInput } from '../../../../helper/campaign-form.type';
import { useSocialCampaignFormStatus } from '../../../../context/campaign-status.provider';
import styles from './unified-campaign-objective-form.module.scss';

const UnifiedCampaignObjectiveForm = () => {
  const { isEditMode, isViewMode } = useSocialCampaignFormStatus();
  const { values, setValues } = useFormikContext<UnifiedCampaignFormInput>();

  const { campaignConfig, isLoading: isLoadingObjectives } = useCampaignObjectives();

  return (
    <FormCardLayout
      headerProps={{
        title: 'Campaign Objective',
        subTitle: 'Shapes bidding strategy, KPIs, and Ad type prioritization across all channels',
        icon: <TargetIcon color={carterColors['purple']} />,
        iconVariant: 'purple',
      }}
    >
      <div className={styles.container}>
        <CampaignObjectivePicker
          selected={values.objective}
          disabled={isEditMode || isViewMode}
          handleObjectiveSelect={objective => {
            setValues(prev => ({ ...prev, objective }));
          }}
          campaignConfig={campaignConfig}
          isLoading={isLoadingObjectives}
        />
        <Typography variant="body-regular" color={carterColors['text-500']}>
          This sets the primary optimization goal. Bid strategy is configured per ad item and will override
          campaign-level defaults
        </Typography>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedCampaignObjectiveForm;
