import { CarterInput } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { BookImage } from '@/lib/icons';
import Field from '@/components/field/field.component';
import UnifiedAdTypePicker from '@/modules/social-campaign-forms/common/unified-ad-type-picker/unified-ad-type-picker.component';
import { useAdTypeManager } from '@/modules/social-campaign-forms/creative/hooks/useAdTypeManager.hook';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import styles from './creative-setup.module.scss';

interface ICreativeSetup {
  isCampaignConfigLoading?: boolean;
  adTypeOptions: Array<{ label: string; value: string; disabled?: boolean }>;
  creativeSizeOptions?: Array<{ label: string; value: string }>;
}

const CreativeSetup: React.FC<ICreativeSetup> = props => {
  const { adTypeOptions = [], isCampaignConfigLoading } = props;
  const { isViewMode, isEditMode } = useCreativeFormContext();
  const { adItem } = useAdItemDetails();
  const { touched, errors, values, setValues, setFieldTouched, handleChange } =
    useFormikContext<UnifiedCreativeFormInput>();

  const { handleAdTypeChange } = useAdTypeManager({
    values,
    setValues,
    setFieldTouched,
    adTypeOptions,
    isEditMode: isEditMode ?? false,
    restrictAdTypesToAdItem: Number(adItem?.adTypes?.length) > 0,
  });

  return (
    <div className={styles.container}>
      <FormHeaderSnippet icon={<BookImage />} title="Creative Setup" subTitle="Set creative name and type" />
      <div className={styles.body_container}>
        <Field label="Creative Name" required errorMessage={touched.name && errors.name}>
          <CarterInput
            placeholder="Enter a name for your creative"
            id="name"
            name="name"
            value={values.name ?? ''}
            onChange={handleChange}
            disabled={isViewMode}
          />
        </Field>
        <Field label="Ad Type" required fullWidth>
          <UnifiedAdTypePicker
            withMargin={false}
            options={adTypeOptions}
            selected={values?.adType ?? ''}
            loading={isCampaignConfigLoading}
            disabled={isEditMode || isViewMode}
            handleAdSelect={adType => handleAdTypeChange(adType as string)}
          />
        </Field>
      </div>
    </div>
  );
};

export default CreativeSetup;
