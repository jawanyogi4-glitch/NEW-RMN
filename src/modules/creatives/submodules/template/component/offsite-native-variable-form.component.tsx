import { Button, CarterInput, CarterSwitch, Typography, carterColors } from 'shyftlabs-dsl';
import { Plus, X } from 'lucide-react';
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
  MAX_MCQ_OPTIONS,
  MIN_MCQ_OPTIONS,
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
    isMultiSelect?: boolean;
    isEditable?: boolean;
    mcqOptions?: string[];
    question?: string;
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
      isMultiSelect: false,
      isEditable: true,
      mcqOptions: ['', ''],
      question: '',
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
        isMultiSelect:
          formValues.fieldType === OffsiteTemplateCardVariableType.Mcq ? Boolean(formValues.isMultiSelect) : undefined,
        isEditable:
          formValues.fieldType === OffsiteTemplateCardVariableType.Mcq ? Boolean(formValues.isEditable) : undefined,
        mcqOptions:
          formValues.fieldType === OffsiteTemplateCardVariableType.Mcq
            ? formValues.mcqOptions.map(opt => opt.trim())
            : undefined,
        question: formValues.fieldType === OffsiteTemplateCardVariableType.Mcq ? formValues.question.trim() : undefined,
      });
      onClose();
    },
  });

  const v = values as typeof values & {
    variableGroup: IabVariableCategory;
    fieldCategory: LeadFieldCategory;
    fieldType: OffsiteTemplateCardVariableType;
    isMultiSelect: boolean;
    isEditable: boolean;
    mcqOptions: string[];
    question: string;
  };

  const handleMcqOptionChange = (index: number, value: string) => {
    const next = [...v.mcqOptions];
    next[index] = value;
    setFieldValue('mcqOptions', next);
  };

  const handleAddMcqOption = () => {
    if (v.mcqOptions.length >= MAX_MCQ_OPTIONS) return;
    setFieldValue('mcqOptions', [...v.mcqOptions, '']);
  };

  const handleRemoveMcqOption = (index: number) => {
    if (v.mcqOptions.length <= MIN_MCQ_OPTIONS) return;
    setFieldValue(
      'mcqOptions',
      v.mcqOptions.filter((_, i) => i !== index),
    );
  };

  const canAddMcqOption = v.mcqOptions.length < MAX_MCQ_OPTIONS;
  const canRemoveMcqOption = v.mcqOptions.length > MIN_MCQ_OPTIONS;
  const mcqOptionsError =
    v.fieldType === OffsiteTemplateCardVariableType.Mcq && (touched as any).mcqOptions
      ? (errors as any).mcqOptions
      : undefined;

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
                maxLength={90}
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

          {v.fieldType === OffsiteTemplateCardVariableType.Mcq ? (
            <>
              <Field label="Question" errorMessage={(touched as any).question && (errors as any).question}>
                <CarterInput
                  name="question"
                  placeholder="Which color do you prefer?"
                  value={v.question}
                  onChange={handleChange}
                />
              </Field>
              <Field
                label="Configure Selection"
                errorMessage={mcqOptionsError}
                RightComponent={() => (
                  <div className={styles.mcq_header_switches}>
                    <CarterSwitch
                      id="is-editable"
                      label="Editable"
                      size="small"
                      checked={v.isEditable}
                      onChange={({ target }) => setFieldValue('isEditable', target.checked)}
                    />
                    <CarterSwitch
                      id="enable-multi-select"
                      label="Enable multi-select"
                      size="small"
                      checked={v.isMultiSelect}
                      onChange={({ target }) => setFieldValue('isMultiSelect', target.checked)}
                    />
                  </div>
                )}
              >
                <div className={styles.mcq_options_container}>
                  <div className={styles.mcq_list}>
                    {v.mcqOptions.map((option, index) => (
                      <div key={index} className={styles.mcq_row}>
                        <span className={styles.mcq_option_label}>
                          <Typography variant="caption-regular" color={carterColors['text-600']}>
                            Option {index + 1}
                          </Typography>
                        </span>
                        <CarterInput
                          value={option}
                          placeholder="Option Name"
                          onChange={({ target }) => handleMcqOptionChange(index, target.value)}
                        />
                        {canRemoveMcqOption ? (
                          <button
                            type="button"
                            className={styles.mcq_remove_button}
                            aria-label={`Remove option ${index + 1}`}
                            onClick={() => handleRemoveMcqOption(index)}
                          >
                            <X size={16} color={carterColors['brand-600']} />
                          </button>
                        ) : (
                          <span className={styles.mcq_remove_spacer} aria-hidden />
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className={styles.mcq_add_button}
                    disabled={!canAddMcqOption}
                    title={canAddMcqOption ? undefined : `Maximum ${MAX_MCQ_OPTIONS} options allowed`}
                    onClick={handleAddMcqOption}
                  >
                    <Plus size={16} color={carterColors['brand-600']} />
                    <Typography variant="body-medium" color={carterColors['brand-700']} fontWeight="Semibold">
                      Add Option
                    </Typography>
                  </button>
                </div>
              </Field>
            </>
          ) : null}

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
