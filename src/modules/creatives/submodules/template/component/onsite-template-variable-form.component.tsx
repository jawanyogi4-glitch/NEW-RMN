import { Button, CarterInput, CarterRadioGroup } from 'shyftlabs-dsl';
import { useFormik } from 'formik';
import { useRef } from 'react';
import Field from '@/components/field/field.component';
import { variableSchema } from '@/common/schemas/template-schema.yup';
import { showAlert } from '@/redux/actions';
import styles from '../styles/components/variable-form.module.scss';
import { TYPE_OPTIONS } from '../constants/template-form.constants';

export type OnsiteTemplateVariableFormProps = {
  onClose: () => void;
  onAssetAdd: (asset: any) => void;
};

/**
 * Drawer form for **onsite** HTML templates: `VariableType`, `%placeholder%` format, and template variable list.
 */
const OnsiteTemplateVariableForm: React.FC<OnsiteTemplateVariableFormProps> = props => {
  const { onClose, onAssetAdd } = props;
  const isAddAnotherClicked = useRef<boolean>(false);

  const { values, touched, errors, setFieldValue, handleChange, handleSubmit, resetForm } = useFormik({
    initialValues: {
      name: '',
      placeholder: '',
      isRequired: true,
      type: TYPE_OPTIONS[0].value,
    },
    validationSchema: variableSchema,
    onSubmit: formValues => {
      onAssetAdd(formValues);
      showAlert({ title: `${formValues.name} variable added`, variant: 'success' });
      if (isAddAnotherClicked.current) {
        resetForm();
        return;
      }
      onClose();
    },
  });

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <div className={styles.body_container}>
        <div className={styles.card}>
          <Field label="Variable Name" errorMessage={touched.name && errors.name}>
            <CarterInput name="name" value={values.name} onChange={handleChange} />
          </Field>
          <Field
            label="Placeholder"
            errorMessage={touched.placeholder && errors.placeholder}
            moreInfo="Expected: %placeholder%"
          >
            <CarterInput name="placeholder" value={values.placeholder} onChange={handleChange} />
          </Field>
          <Field label="Type" errorMessage={touched.type && errors.type}>
            <CarterRadioGroup
              options={TYPE_OPTIONS}
              value={values.type}
              radioFirst
              textProps={{
                fontWeight: '500',
                fontSize: '14px',
              }}
              onValueChange={newValue => setFieldValue('type', newValue)}
            />
          </Field>
        </div>
        <div className={styles.actions_container}>
          <Button
            variant="secondary"
            type="submit"
            label="Save and Add Another"
            onClick={() => {
              isAddAnotherClicked.current = true;
            }}
          />
          <Button
            variant="primary"
            type="submit"
            label="Save and Create Variable"
            onClick={() => {
              isAddAnotherClicked.current = false;
            }}
          />
        </div>
      </div>
    </form>
  );
};

export default OnsiteTemplateVariableForm;
