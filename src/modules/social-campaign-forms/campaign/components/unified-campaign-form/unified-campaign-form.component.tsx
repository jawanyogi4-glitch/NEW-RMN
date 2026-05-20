import { Button, carterColors } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useRouter } from 'next/router';
import { ChevronRightIcon as ChevronRight } from '@/lib/icons';
import UnifiedBasicDetailsForm from '../common/unified-basic-details-form/unified-basic-details-form.component';
import UnifiedCampaignCapForm from '../common/unified-campaign-cap-form/unified-campaign-cap-form.component';
import UnifiedCampaignObjectiveForm from '../common/unified-campaign-objective-form/unified-campaign-objective-form.component';
import UnifiedCampaignOptimizationForm from '../common/unified-campaign-optimization-form/unified-campaign-optimization-form.component';
import { UnifiedCampaignFormInput } from '../../helper/campaign-form.type';
import UnifiedCampaignInfoHeader from '../common/unified-campaign-info-header/unified-campaign-info-header.component';
import styles from './unified-campaign-form.module.scss';

const UnifiedCampaignForm = () => {
  const { query } = useRouter();
  const isEditCampaign = !!query?.campaignId;
  const { dirty, isValid, submitForm } = useFormikContext<UnifiedCampaignFormInput>();

  return (
    <div className={styles.container}>
      <UnifiedCampaignInfoHeader />
      <UnifiedBasicDetailsForm />
      <UnifiedCampaignObjectiveForm />
      <UnifiedCampaignCapForm />
      <UnifiedCampaignOptimizationForm />

      <div className={styles.navigate_to_next}>
        <Button
          icon={<ChevronRight color={!dirty || !isValid ? carterColors['grey-600'] : carterColors['brand-600']} />}
          variant="tertiary"
          label={isEditCampaign ? 'Save & Exit' : 'Save & Proceed'}
          disabled={!dirty || !isValid}
          onClick={submitForm}
        />
      </div>
    </div>
  );
};

export default UnifiedCampaignForm;
