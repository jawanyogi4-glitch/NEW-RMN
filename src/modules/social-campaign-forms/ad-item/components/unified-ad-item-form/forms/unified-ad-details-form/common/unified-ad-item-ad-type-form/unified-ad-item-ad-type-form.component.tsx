import { useFormikContext } from 'formik';
import { carterColors, CarterSwitch } from 'shyftlabs-dsl';
import { UniversalFieldConfig } from 'types';
import { useEffect, useRef } from 'react';
import Field from '@/components/field/field.component';
import UnifiedAdTypePicker from '@/modules/social-campaign-forms/common/unified-ad-type-picker/unified-ad-type-picker.component';
import { UnifiedAdItemFormInput } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { useAdTypePickerForSocialAd } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import { SquareMousePointer } from '@/lib/icons';
import styles from './unified-ad-item-ad-type-form.module.scss';

interface IUnifiedAdItemAdTypeForm {
  configData?: Array<UniversalFieldConfig>;
  isDealTypeSelected: boolean;
}

const UnifiedAdItemAdTypeForm: React.FC<IUnifiedAdItemAdTypeForm> = props => {
  const { isDealTypeSelected, configData } = props;

  const { adItem } = useAdItemDetails();

  const { errors, values, setFieldValue } = useFormikContext<UnifiedAdItemFormInput>();

  const {
    adTypeOptions,
    supportedAdTypes,
    lockedAdTypes,
    isAllAdTypeToggleDisabled,
    isAllAdTypesChecked,
    getAdTypesForAllToggle,
    getValidAdTypesFromSelection,
  } = useAdTypePickerForSocialAd({
    data: configData,
    adItem,
    values,
  });

  const prevSupportedAdTypesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const prevTypes = prevSupportedAdTypesRef.current;

    // Case 1: No channels selected (supportedAdTypes is empty)
    // Reset to only locked ad types from edit mode
    if (supportedAdTypes.size === 0) {
      // Only update if previous had values (to avoid running on initial mount with no channels)
      if (prevTypes.size > 0 && values.adTypes && values.adTypes.length > 0) {
        // Keep only locked ad types, clear newly added ones
        const onlyLockedTypes = values.adTypes.filter(type => lockedAdTypes.includes(type));
        if (onlyLockedTypes.length !== values.adTypes.length) {
          setFieldValue('adTypes', onlyLockedTypes);
        }
      }
      prevSupportedAdTypesRef.current = new Set();
      return;
    }

    // Case 2: Channels are selected, filter invalid ad types
    const typesChanged =
      supportedAdTypes.size !== prevTypes.size || Array.from(supportedAdTypes).some(type => !prevTypes.has(type));

    prevSupportedAdTypesRef.current = new Set(supportedAdTypes);

    // Only filter ad types if supported types actually changed
    if (typesChanged && values.adTypes && values.adTypes.length > 0) {
      const validAdTypes = getValidAdTypesFromSelection(values.adTypes);
      if (validAdTypes.length !== values.adTypes.length) {
        setFieldValue('adTypes', validAdTypes);
      }
    }
  }, [supportedAdTypes, values.adTypes, getValidAdTypesFromSelection, setFieldValue, lockedAdTypes]);

  const handleAllAdTypeChange = (checked: boolean) => {
    const updatedAdTypes = getAdTypesForAllToggle(checked);
    setFieldValue('adTypes', updatedAdTypes);
  };

  return (
    <FormCardLayout
      headerProps={{
        icon: <SquareMousePointer color={carterColors['green-500']} />,
        iconVariant: 'success',
        title: 'Ad Types',
        subTitle:
          'Select all ad formats for this ad item. Only types supported by your selected channels will be active.',
      }}
    >
      <div className={styles.container}>
        <Field
          label="Ad Type"
          fullWidth
          required
          errorMessage={errors.adTypes}
          RightComponent={() => {
            // Hide "All Ad Types" toggle for PMP/Preferred Deal
            if (isDealTypeSelected) return null;
            return (
              <div className={styles.switch_container}>
                <CarterSwitch
                  id="select-all-ads"
                  label="All Ad Type"
                  name="select-all-ads"
                  size="small"
                  checked={isAllAdTypesChecked}
                  disabled={isAllAdTypeToggleDisabled}
                  onChange={e => handleAllAdTypeChange(e.target.checked)}
                />
              </div>
            );
          }}
        >
          <UnifiedAdTypePicker
            multiple={!isDealTypeSelected}
            withMargin={false}
            options={adTypeOptions}
            selected={values.adTypes ?? []}
            handleAdSelect={item => {
              setFieldValue('adTypes', item);
            }}
          />
        </Field>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAdItemAdTypeForm;
