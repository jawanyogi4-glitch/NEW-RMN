import { CarterInput, CarterMultiSelect, Typography } from 'shyftlabs-dsl';
import { AdItemType, ChannelCode } from 'types';
import Field from '@/components/field/field.component';
import UnifiedAdTypePicker from '@/modules/social-campaign-forms/common/unified-ad-type-picker/unified-ad-type-picker.component';
import { isAdType } from '@/modules/social-campaign-forms/helpers/unified-creative-form.helper';
import CoppaCheckboxField from '../coppa-checkbox-field.component';
import styles from '../../styles/social-creative-form.module.scss';

interface SocialCreativeFormFieldsProps {
  values: any;
  touched: any;
  errors: any;
  isViewMode: boolean;
  isEditMode: boolean;
  handleChange: (e: any) => void;
  setFieldValue: (field: string, value: any) => void;
  creativeSizeOptions: Array<{ label: string; value: string }>;
  adTypeOptions: Array<{ label: string; value: string; disabled?: boolean }>;
  handleAdTypeChange: (adType: string) => void;
  adItem: any;
}

const SocialCreativeFormFields: React.FC<SocialCreativeFormFieldsProps> = ({
  values,
  touched,
  errors,
  isViewMode,
  isEditMode,
  handleChange,
  setFieldValue,
  creativeSizeOptions,
  adTypeOptions,
  handleAdTypeChange,
  adItem,
}) => {
  const shouldShowCoppa = !(values.adType === 'NATIVE' && adItem?.adAccounts?.find((el: any) => el?.dspCode === ChannelCode.CarterDsp));
  const shouldShowCreativeSize = !isAdType(values?.adType as AdItemType, AdItemType.Display) && shouldShowCoppa;

  return (
    <div className={styles.placement_wrapper}>
      <Field label="Creative Name" fullWidth required errorMessage={touched.name && errors.name}>
        <CarterInput
          id="name"
          name="name"
          value={values.name || ''}
          onChange={handleChange}
          width="100%"
          placeholder="Enter a name for your Creative"
          disabled={isViewMode}
        />
      </Field>

      {shouldShowCoppa && (
        <CoppaCheckboxField
          checked={!!values.coppaAllowed}
          disabled={isViewMode}
          onChange={checked => setFieldValue('coppaAllowed', checked)}
        />
      )}

      {shouldShowCreativeSize && (
        <Field label="Creative Size" fullWidth required errorMessage={touched.size && errors.size}>
          <CarterMultiSelect
            options={Array.from(new Set(creativeSizeOptions.map(item => item.value)))}
            value={values.size || []}
            disabled={isViewMode}
            isOptionEqualToValue={(opt, val) => opt === val}
            onChange={(e, selected) => {
              setFieldValue('size', selected);
            }}
            renderItem={item => <Typography>{item}</Typography>}
            placeholder="Select creative sizes"
          />
        </Field>
      )}

      <Field label="Ad Type" fullWidth>
        <UnifiedAdTypePicker
          withMargin={false}
          options={adTypeOptions}
          selected={values?.adType}
          disabled={isEditMode || isViewMode}
          handleAdSelect={adType => handleAdTypeChange(adType as string)}
        />
      </Field>
    </div>
  );
};

export default SocialCreativeFormFields;
