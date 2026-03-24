import React, { useMemo } from 'react';
import { Form, useFormikContext } from 'formik';
import { DspTranslation } from '../../types/dsp-translation.types';
import { groupCampaignFields } from '../../helpers/dsp-translation-field.helper';
import DynamicFieldRenderer from '../../components/dynamic-field-renderer.component';
import styles from '../styles/offsite-campaign-edit-form.module.scss';

interface OffsiteCampaignEditFormProps {
  dspTranslations: DspTranslation[];
}

const OffsiteCampaignEditForm: React.FC<OffsiteCampaignEditFormProps> = ({ dspTranslations }) => {
  const { values, setFieldValue, errors } = useFormikContext<Record<string, any>>();

  const { editable } = useMemo(() => groupCampaignFields(dspTranslations), [dspTranslations]);

  return (
    <Form>
      <div className={styles.form_container}>
        {editable.length > 0 && (
          <div className={styles.editable_section}>
            <div className={styles.fields_grid}>
              {editable.map(field => (
                <DynamicFieldRenderer
                  key={field.key}
                  field={field}
                  value={values[field.key]}
                  onChange={setFieldValue}
                  error={errors[field.key] as string}
                  allFields={editable}
                  formValues={values}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </Form>
  );
};

export default OffsiteCampaignEditForm;
