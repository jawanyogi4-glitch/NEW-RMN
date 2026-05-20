import { Button, CarterInput, Typography, carterColors } from 'shyftlabs-dsl';
import { IabVariableCategory, LeadFieldCategory, OffsiteTemplateCardVariableType } from 'types';
import { useFormik } from 'formik';
import { useMemo } from 'react';
import Field from '@/components/field/field.component';
import { createOffsiteNativeVariableFormValidationSchema } from '@/common/schemas/offsite-native-variable-form-schema.yup';
import styles from '../styles/components/variable-form.module.scss';
import {
  IAB_VARIABLE_GROUP_OPTIONS,
  OFFSITE_CARD_VARIABLE_TYPE_GRID_OPTIONS,
  OFFSITE_CARD_VARIABLE_TYPE_ICONS,
  LEAD_FIELD_CATEGORY_OPTIONS,
} from '../constants/template-form.constants';

export type OffsiteNativeVariableFormProps = {
  defaultVariableGroup?: IabVariableCategory;
  onClose: () => void;
  onCreateOffsiteVariable: (input: {
    name: string;
    placeholder: string;
    variableGroup: IabVariableCategory;
    leadFieldCategory?: LeadFieldCategory;
    fieldType: OffsiteTemplateCardVariableType;
    isRequired: boolean;
  }) => Promise<void>;
};

/**
 * Drawer form for **offsite native** templates: IAB category, lead field category, and {@link OffsiteTemplateCardVariableType}.
 */
const OffsiteNativeVariableForm: React.FC<OffsiteNativeVariableFormProps> = props => {
  const { defaultVariableGroup = IabVariableCategory.General, onClose, onCreateOffsiteVariable } = props;

  const validationSchema = useMemo(() => createOffsiteNativeVariableFormValidationSchema(), []);

  const { values, touched, errors, isValid, isSubmitting, setFieldValue, handleChange, handleSubmit } = useFormik({
    initialValues: {
      name: '',
      placeholder: '',
      isRequired: true,
      variableGroup: defaultVariableGroup,
      fieldCategory: LeadFieldCategory.IntroScreen,
      fieldType: OffsiteTemplateCardVariableType.Text,
      mcqOptions: ['', ''],
    },
    enableReinitialize: true,
    validationSchema,
    onSubmit: async formValues => {
      await onCreateOffsiteVariable({
        name: formValues.name,
        placeholder: formValues.placeholder,
        variableGroup: formValues.variableGroup,
        leadFieldCategory: formValues.variableGroup === IabVariableCategory.Lead ? formValues.fieldCategory : undefined,
        fieldType: formValues.fieldType,
        isRequired: Boolean(formValues.isRequired),
      });
      onClose();
    },
  });

  const v = values as typeof values & {
    variableGroup: IabVariableCategory;
    fieldCategory: LeadFieldCategory;
    fieldType: OffsiteTemplateCardVariableType;
    mcqOptions: string[];
  };

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <div className={styles.body_container}>
        <div className={styles.card}>
          <Field label="Variable Name" errorMessage={touched.name && errors.name}>
            <CarterInput name="name" placeholder="Enter name" value={values.name} onChange={handleChange} />
            <Typography
              variant="caption-regular"
              color={carterColors['text-600']}
              textAlign="left"
              verticalPadding="4px"
            >
              A slug will be auto-generated from this name.
            </Typography>
          </Field>
          <Field
            label="Placeholder"
            errorMessage={touched.placeholder && errors.placeholder}
            moreInfo="A slug will be auto-generated from this name."
          >
            <div className={styles.placeholder_wrapper}>
              <CarterInput
                name="placeholder"
                placeholder="Enter placeholder"
                value={values.placeholder}
                onChange={handleChange}
              />
              <Typography variant="caption-regular" color={carterColors['text-600']} textAlign="right">
                {values.placeholder?.length ?? 0}/90
              </Typography>
            </div>
          </Field>
          <Field
            label="Variable Group"
            errorMessage={(touched as any).variableGroup && (errors as any).variableGroup}
            footerNote="Lead Gen fields appear in a separate section and are only active when Lead Gen is enabled."
          >
            <div className={styles.variable_group_row} role="radiogroup" aria-label="Variable group">
              {IAB_VARIABLE_GROUP_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={v.variableGroup === opt.value}
                  className={styles.variable_group_segment}
                  data-selected={v.variableGroup === opt.value}
                  onClick={() => setFieldValue('variableGroup', opt.value)}
                >
                  <Typography variant="body-medium" color={carterColors['text-900']} fontWeight="Semibold">
                    {opt.label}
                  </Typography>
                </button>
              ))}
            </div>
          </Field>
          {v.variableGroup === IabVariableCategory.Lead ? (
            <Field
              label="Field Category"
              errorMessage={(touched as any).fieldCategory && (errors as any).fieldCategory}
              moreInfo="Exclusively for Lead Generation"
            >
              <div className={styles.variable_group_row} role="radiogroup" aria-label="Field category">
                {LEAD_FIELD_CATEGORY_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={v.fieldCategory === opt.value}
                    className={styles.variable_group_segment}
                    data-selected={v.fieldCategory === opt.value}
                    onClick={() => setFieldValue('fieldCategory', opt.value)}
                  >
                    <Typography variant="body-medium" color={carterColors['text-900']} fontWeight="Semibold">
                      {opt.label}
                    </Typography>
                  </button>
                ))}
              </div>
            </Field>
          ) : null}
          <Field label="Field Type" errorMessage={(touched as any).fieldType && (errors as any).fieldType}>
            <div className={styles.field_type_grid}>
              {OFFSITE_CARD_VARIABLE_TYPE_GRID_OPTIONS.map(opt => {
                const Icon = OFFSITE_CARD_VARIABLE_TYPE_ICONS[opt.value];
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={styles.field_type_button}
                    data-selected={v.fieldType === opt.value}
                    onClick={() => setFieldValue('fieldType', opt.value)}
                  >
                    <span className={styles.field_type_button_inner}>
                      <Icon className={styles.field_type_icon} aria-hidden size={20} strokeWidth={1.75} />
                      <Typography variant="body-medium" color={carterColors['text-900']}>
                        {opt.label}
                      </Typography>
                    </span>
                  </button>
                );
              })}
            </div>
          </Field>

          {v.fieldType === OffsiteTemplateCardVariableType.Boolean ? (
            <Field label="Configure">
              <div className={styles.configure_block}>
                <Typography variant="caption-regular" color={carterColors['text-600']}>
                  Boolean fields use fixed options.
                </Typography>
                <div className={styles.boolean_row}>
                  <CarterInput value="Yes" disabled />
                  <CarterInput value="No" disabled />
                </div>
              </div>
            </Field>
          ) : null}
        </div>
        <div className={styles.actions_container}>
          <Button variant="secondary" type="button" label="Cancel" onClick={onClose} />
          <Button variant="primary" type="submit" label="Create Variable" disabled={!isValid || isSubmitting} />
        </div>
      </div>
    </form>
  );
};

export default OffsiteNativeVariableForm;
