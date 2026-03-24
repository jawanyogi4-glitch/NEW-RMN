import useSWR from 'swr';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import { useEffect, useMemo, useState } from 'react';
import isEqual from 'lodash/isEqual';
import { AudienceTargetKeyValuesInput, AudienceTargetKeyValuesType, StatusType } from 'types';
import { carterColors, CarterInput, Typography, Button, CarterRadioGroup } from 'shyftlabs-dsl';
import PageHeader from '@/components/page-header/page-header.component';
import Field from '@/components/field/field.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { addAudienceKeyValuesSchema } from '@/common/schemas.yup';
import AudienceService from '@/services/audience/audience.service';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import logger from '@/common/logger';
import { NextPageWithLayout } from '@/types/common';
import ROUTES from '@/common/routes';
import styles from '../styles/key-values-form.module.scss';

const KeyValuesForm: NextPageWithLayout = () => {
  const [editValues, setEditValues] = useState({});
  const router = useRouter();
  const audienceService = useMemo(() => new AudienceService(), []);
  const id = router.query.id as string;
  const { showAlert } = useAlert();

  const { data: keyValuesData } = useSWR(
    {
      key: 'getKeyValuesById',
      id,
    },
    payload => (payload.id ? audienceService.getKeyValuesById({ id: payload.id }) : undefined),
  );

  const keyValuesInfo = keyValuesData?.data?.audienceTargetKeyValuesById;

  const keyValuesFormInput = useFormik({
    initialValues: {
      keyName: '',
      targetKey: '',
      valueType: '',
      valueDetails: '',
      status: '',
    },
    validationSchema: addAudienceKeyValuesSchema,
    onSubmit: async formValues => {
      try {
        const payload: AudienceTargetKeyValuesInput = {
          name: formValues.keyName,
          targetingKey: formValues.targetKey,
          status: keyValuesInfo?.status || StatusType.Active,
          type: formValues.valueType,
          values: formValues.valueDetails.split(','),
        };
        if (id) {
          await audienceService.updateKeyValue(id, payload);
          showAlert('Key/Value Update Successfully', AlertVariant.SUCCESS);
        } else {
          await audienceService.createKeyValue(payload);
          showAlert('Key/Value Created Successfully', AlertVariant.SUCCESS);
        }
        router.back();
      } catch (error) {
        logger.error(error);
      }
    },
  });

  const { errors, touched, values, setFieldValue, handleChange } = keyValuesFormInput;

  useEffect(() => {
    if (keyValuesInfo) {
      const item = {
        keyName: keyValuesInfo?.name ?? '',
        targetKey: keyValuesInfo?.targetingKey ?? '',
        valueType: keyValuesInfo?.type ?? '',
        valueDetails: keyValuesInfo?.values?.join(', ') ?? '',
        status: keyValuesInfo.status ?? StatusType.Active,
      };
      keyValuesFormInput.setValues(item);
      setEditValues(item);
    }
  }, [keyValuesInfo]);

  const radioOptions = [
    {
      label: 'Text',
      value: AudienceTargetKeyValuesType.Text,
    },
    {
      label: 'Numeric',
      value: AudienceTargetKeyValuesType.Numeric,
    },
  ];

  const isEditForm = !!router.query.id;

  const breadcrumbs = [
    { url: ROUTES.AUDIENCE.KEY_VALUES, label: 'Key/Value' },
    { label: isEditForm ? 'Edit Key/Value' : 'Create New Key/Value' },
  ];

  return (
    <form onSubmit={keyValuesFormInput.handleSubmit}>
      <PageHeader
        breadcrumbs={breadcrumbs}
        title={id ? 'Edit Key' : 'Create New Key'}
        ActionComponent={() => (
          <div className={styles.form_actions}>
            <Button label="Cancel" size="small" type="button" variant="text-only" onClick={() => router.back()} />
            <Button
              label={id ? 'Save Changes' : 'Create Key'}
              disabled={
                (id && isEqual(keyValuesFormInput.values, editValues)) ||
                !keyValuesFormInput.isValid ||
                !keyValuesFormInput.dirty
              }
              size="small"
              variant="primary"
              type="submit"
              data-testid={!id ? 'audience-create-key-button' : 'submit-button'}
            />
          </div>
        )}
      />
      <div className={styles.container}>
        <div className={styles.inner_container}>
          <section className={styles.form_section}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Key Details
            </Typography>
            <div className={styles.key_details}>
              <CarterInput
                data-testid="audience-keyname-input"
                autoComplete="off"
                labelProps={{
                  label: 'Name *',
                }}
                errorMessage={errors.keyName && touched.keyName ? styles.input_error : ''}
                width="100%"
                required
                name="keyName"
                placeholder="Input the name for this Key"
                value={values.keyName}
                onChange={handleChange}
              />
              <CarterInput
                data-testid="audience-targetkey-input"
                labelProps={{
                  label: 'Targeting Key *',
                }}
                required
                autoComplete="off"
                errorMessage={errors.targetKey && touched.targetKey ? styles.input_error : ''}
                width="100%"
                name="targetKey"
                placeholder="Short form of the Key that will be shown in ad request"
                value={values.targetKey}
                onChange={handleChange}
              />
            </div>
          </section>
          <section className={styles.form_section}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Value Type
            </Typography>
            <Field
              className={styles.value_type}
              label="Select Type"
              required
              moreInfo="Determine whether the value corresponding to this key is text or numerical."
              errorMessage={touched.valueType && errors.valueType}
            >
              <CarterRadioGroup
                options={radioOptions}
                value={values.valueType}
                radioFirst
                onValueChange={newValue => setFieldValue('valueType', newValue)}
                textProps={{
                  fontSize: '14px',
                  fontWeight: '500',
                  color: carterColors['text-900'],
                }}
              />
            </Field>
          </section>
          <section className={styles.form_section}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Value Detail
            </Typography>
            <Field
              className={styles.value_type}
              label="Add Values"
              required
              moreInfo="Input all selectable values associated with this key."
            >
              <CarterInput
                data-testid="audience-valuedetails-input"
                autoComplete="off"
                className={errors.valueDetails && touched.valueDetails ? styles.input_error : ''}
                width="100%"
                required
                errorMessage={(touched.valueDetails && errors.valueDetails) || ''}
                name="valueDetails"
                placeholder="Type in values and use commas to separate"
                value={values.valueDetails}
                onChange={handleChange}
              />
            </Field>
          </section>
        </div>
      </div>
    </form>
  );
};

KeyValuesForm.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default KeyValuesForm;
