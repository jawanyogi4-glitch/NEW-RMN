import { useFormikContext } from 'formik';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { ChevronRightIcon } from '@/lib/icons';
import { showDialog } from '@/redux/actions';
import useUser from '@/contexts/user-data/user-data.hook';
import { UnifiedAdItemFormInput, UnifiedAudienceTargetingOptionType } from '../../../helper/social-ad-item-form-types';
import { IFormSectionProps } from '../../ad-item-form.component';
import { getDialogPropsForTargeting } from '../../../helper/remove-targeting.helper';
import { useAdItemFormStatus } from '../../../context/ad-item-status.provider';
import styles from './unified-ad-item-placement-inventory-form.module.scss';
import UnifiedAdItemChannelSpecificForm from './unified-ad-item-channel-specific-form/unified-ad-item-channel-specific-form.component';
import UnifiedAdItemInventoryControlForm from './unified-ad-item-inventory-control-form/unified-ad-item-inventory-control-form.component';
import UnifiedAdItemPlacementForm from './unified-ad-item-placement-form/unified-ad-item-placement-form.component';

const UnifiedAdItemPlacementInventoryForm: React.FC<IFormSectionProps> = ({ onValidate, validationErrors }) => {
  const router = useRouter();
  const { isViewMode } = useAdItemFormStatus();
  const { isAdvertiser } = useUser();
  const { submitForm, setValues, setFieldValue, setFieldTouched } = useFormikContext<UnifiedAdItemFormInput>();
  const handleSaveAndProceed = async () => {
    if (onValidate) {
      const isValid = await onValidate();
      if (isValid) {
        submitForm();
      }
    }
  };

  const handleRemoveTargeting = (type: UnifiedAudienceTargetingOptionType) => {
    const dialogBaseProps = getDialogPropsForTargeting(type, setValues, setFieldValue, isAdvertiser, setFieldTouched);
    showDialog({
      ...dialogBaseProps,
      variant: 'danger',
      confirmButtonProps: {
        label: 'Yes, Delete',
        ...dialogBaseProps.confirmButtonProps,
      },
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="h2-semibold" color={carterColors['text-900']}>
          Placement & Inventory
        </Typography>
        <Typography variant="body-regular" color={carterColors['text-600']}>
          Select the exact placements within each channel where your ads will appear.
        </Typography>
      </div>

      <UnifiedAdItemPlacementForm isEditMode={!isViewMode} handleRemoveTargeting={handleRemoveTargeting} />

      <UnifiedAdItemChannelSpecificForm />

      <UnifiedAdItemInventoryControlForm handleRemoveTargeting={handleRemoveTargeting} />

      <div className={styles.navigate_to_next}>
        <Button
          icon={
            <ChevronRightIcon
              color={
                validationErrors && validationErrors?.length > 0 ? carterColors['grey-600'] : carterColors['brand-600']
              }
            />
          }
          variant="tertiary"
          label={router?.query?.step ? 'Save & Proceed' : 'Save & Exit'}
          disabled={validationErrors && validationErrors?.length > 0}
          onClick={handleSaveAndProceed}
        />
      </div>
    </div>
  );
};

export default UnifiedAdItemPlacementInventoryForm;
