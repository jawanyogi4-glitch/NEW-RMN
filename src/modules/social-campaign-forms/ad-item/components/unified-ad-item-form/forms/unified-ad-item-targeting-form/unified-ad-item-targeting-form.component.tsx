import { ChevronRight } from 'lucide-react';
import { useFormikContext } from 'formik';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { showDialog } from '@/redux/actions';
import useUser from '@/contexts/user-data/user-data.hook';
import { IFormSectionProps } from '../../ad-item-form.component';
import {
  UnifiedAdItemFormInput,
  UnifiedAudienceTargetingOptionType,
} from '../../../../helper/social-ad-item-form-types';
import { useAdItemFormStatus } from '../../../../context/ad-item-status.provider';
import { getDialogPropsForTargeting } from '../../../../helper/remove-targeting.helper';
import styles from './unified-ad-item-targeting-form.module.scss';
import UnifiedAdItemCategoryTargetingForm from './unified-ad-item-category-targeting-form/unified-ad-item-category-targeting-form.component';
import UnifiedAdItemAudienceForm from './unified-ad-item-audience-form/unified-ad-item-audience-form.component';
import UnifiedAdItemGeographicForm from './unified-ad-item-geographic-form/unified-ad-item-geographic-form.component';
import UnifiedAdItemDemographicForm from './unified-ad-item-demographic-form/unified-ad-item-demographic-form.component';
import UnifiedAdItemKeywordForm from './unified-ad-item-keyword-form/unified-ad-item-keyword-form.component';

const UnifiedAdItemTargetingForm: React.FC<IFormSectionProps> = ({ onValidate, onNavigateNext }) => {
  const { setFieldValue, setValues, setFieldTouched } = useFormikContext<UnifiedAdItemFormInput>();
  const { isViewMode } = useAdItemFormStatus();
  const { isAdvertiser } = useUser();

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

  const handleSaveAndProceed = async () => {
    if (onValidate) {
      const isValid = await onValidate();
      if (isValid) {
        onNavigateNext?.();
      }
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="h2-semibold" color={carterColors['text-900']}>
          Targeting Setup
        </Typography>
        <Typography variant="body-regular" color={carterColors['text-600']}>
          Define your audience. Targeting applies across all selected channels. Some options only activate on channels
          that support them.
        </Typography>
      </div>
      <UnifiedAdItemDemographicForm handleRemoveTargeting={handleRemoveTargeting} />

      <UnifiedAdItemGeographicForm handleRemoveTargeting={handleRemoveTargeting} />

      <UnifiedAdItemKeywordForm handleRemoveTargeting={handleRemoveTargeting} />

      <UnifiedAdItemAudienceForm handleRemoveTargeting={handleRemoveTargeting} />

      <UnifiedAdItemCategoryTargetingForm handleRemoveTargeting={handleRemoveTargeting} />

      <div className={styles.navigate_to_next}>
        <Button
          icon={<ChevronRight color={carterColors['brand-600']} />}
          variant="tertiary"
          label="Save & Proceed"
          disabled={isViewMode}
          onClick={handleSaveAndProceed}
        >
          Save & Proceed
        </Button>
      </div>
    </div>
  );
};

export default UnifiedAdItemTargetingForm;
