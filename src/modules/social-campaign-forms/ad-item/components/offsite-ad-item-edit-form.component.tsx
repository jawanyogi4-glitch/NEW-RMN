import React, { useMemo } from 'react';
import { Form, useFormikContext } from 'formik';
import { CarterAccordion, Typography, carterColors } from 'shyftlabs-dsl';
import { BookUser } from 'lucide-react';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { DspTranslation } from '../../types/dsp-translation.types';
import { groupAdItemFields } from '../../helpers/dsp-translation-field.helper';
import DynamicFieldRenderer from '../../components/dynamic-field-renderer.component';
import styles from '../styles/offsite-ad-item-edit-form.module.scss';

interface OffsiteAdItemEditFormProps {
  dspTranslations: DspTranslation[];
}

const OffsiteAdItemEditForm: React.FC<OffsiteAdItemEditFormProps> = ({ dspTranslations }) => {
  const { values, setFieldValue, errors } = useFormikContext<Record<string, any>>();

  const { adItem, budget, targeting, other } = useMemo(() => groupAdItemFields(dspTranslations), [dspTranslations]);

  const renderFieldsGrid = (fields: DspTranslation[] | undefined) => {
    if (!fields || fields.length === 0) return null;

    return (
      <div className={styles.fields_grid}>
        {fields.map(field => (
          <DynamicFieldRenderer
            key={field.key}
            field={field}
            value={values[field.key]}
            onChange={setFieldValue}
            error={errors[field.key] as string}
            allFields={fields}
            formValues={values}
          />
        ))}
      </div>
    );
  };

  return (
    <Form>
      <div className={styles.form_container}>
        {adItem && adItem.length > 0 && (
          <CarterAccordion
            variant="secondary"
            defaultOpen={true}
            headerHeight={76}
            headerPadding="16px"
            title={
              <FormHeaderSnippet
                icon={<BookUser size={20} />}
                title="Ad Item"
                subTitle="Ad Item specific details and configurations"
                borderBottom={false}
                noPadding
              />
            }
          >
            <div className={styles.accordion_section}>{renderFieldsGrid(adItem)}</div>
          </CarterAccordion>
        )}

        {budget && budget.length > 0 && (
          <CarterAccordion
            variant="secondary"
            defaultOpen={true}
            headerHeight={76}
            headerPadding="16px"
            title={
              <FormHeaderSnippet
                icon={<BookUser size={20} />}
                title="Budget & Bidding"
                subTitle="Add details related to budget and bidding strategies"
                borderBottom={false}
                noPadding
              />
            }
          >
            <div className={styles.accordion_section}>{renderFieldsGrid(budget)}</div>
          </CarterAccordion>
        )}

        {targeting && targeting.length > 0 && (
          <CarterAccordion
            variant="secondary"
            defaultOpen={true}
            headerHeight={76}
            headerPadding="16px"
            title={
              <FormHeaderSnippet
                icon={<BookUser size={20} />}
                title="Targeting & Placement"
                subTitle="Define your audience targeting and ad placements"
                borderBottom={false}
                noPadding
              />
            }
          >
            <div className={styles.accordion_section}>{renderFieldsGrid(targeting)}</div>
          </CarterAccordion>
        )}

        {other && other.length > 0 && (
          <div className={styles.accordion_section}>
            <CarterAccordion
              variant="secondary"
              defaultOpen={false}
              title={
                <Typography horizontalPadding="14px" variant="subtitle-bold" color={carterColors['text-900']}>
                  Additional Fields
                </Typography>
              }
            >
              {renderFieldsGrid(other)}
            </CarterAccordion>
          </div>
        )}
      </div>
    </Form>
  );
};

export default OffsiteAdItemEditForm;
