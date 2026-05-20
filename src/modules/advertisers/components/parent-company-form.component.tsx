import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import useSWR from 'swr';
import { CarterInput, Button as CarterButton, Typography, CarterSwitch, carterColors } from 'shyftlabs-dsl';
import { ParentCompanyInput } from 'types';
import { Grid } from '@/lib/material-ui';
import PageHeader from '@/components/page-header/page-header.component';
import Field from '@/components/field/field.component';
import { addParentCompanySchema } from '@/common/schemas/advertiser-schema.yup';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import { PlusIcon } from '@/lib/icons';
import { showAlert } from '@/redux/actions';
import styles from '../styles/parent-advertiser-form.module.scss';

type ParentCompanyFormInput = ParentCompanyInput & { customize?: boolean };

const ParentCompanyForm = () => {
  const router = useRouter();
  const randomId = useRef<string>();
  const parentCompanyId = router.query.id as string;
  const isEditForm = !!parentCompanyId;
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const [initialValues, setInitialValues] = useState<ParentCompanyFormInput>({
    name: '',
    customId: '',
    customize: false,
  });

  useEffect(() => {
    randomId.current = (
      Math.random().toString(36).substring(2, 6) + Math.floor(1000 + Math.random() * 9000)
    ).toUpperCase();
  }, []);

  useSWR(
    { key: 'getParentCompanyById', parentCompanyId },
    payload =>
      payload.parentCompanyId ? parentCompanyService.getParentCompanyById(payload.parentCompanyId) : undefined,
    {
      onSuccess: response => {
        const parentCompany = response?.parentCompanyById;
        if (parentCompany?.id) {
          setInitialValues(prev => ({
            ...prev,
            name: parentCompany.name,
            customId: parentCompany.customId,
            customize: !!parentCompany.customId,
          }));
        }
      },
    },
  );

  const onSubmit = async (formValues: ParentCompanyFormInput) => {
    const { customize, ...rest } = formValues;
    const parentCompany = { ...rest, ...(!customize && { customId: randomId.current }) };
    let isCompleted;
    if (isEditForm) {
      const response = await parentCompanyService.updateParentCompany({
        id: parentCompanyId,
        parentCompany,
      });
      if (response.data?.updateParentCompany?.id) {
        isCompleted = true;
        showAlert({
          title: 'Parent company successfully updated!',
          variant: 'success',
        });
      }
    } else {
      const response = await parentCompanyService.createParentCompany({
        parentCompany,
      });
      if (response.data?.createParentCompany?.id) {
        isCompleted = true;
        showAlert({
          title: 'Parent company successfully created!',
          variant: 'success',
        });
      }
    }
    if (isCompleted) {
      router.back();
    } else {
      showAlert({
        title: 'Something went wrong',
        variant: 'danger',
      });
    }
  };

  const ParentCompanyCreateForm = useFormik<ParentCompanyFormInput>({
    initialValues,
    enableReinitialize: true,
    validationSchema: addParentCompanySchema,
    onSubmit,
  });

  const { errors, touched, values, dirty, handleChange, setFieldValue, handleBlur, handleSubmit } =
    ParentCompanyCreateForm;

  return (
    <form onSubmit={handleSubmit}>
      <PageHeader
        title={isEditForm ? 'Edit Parent Company' : 'Create Parent Company'}
        ActionComponent={() => (
          <div className={styles.form_actions}>
            <CarterButton label="Cancel" variant="text-only" type="button" onClick={() => router.back()} />
            <CarterButton
              data-testid="continue-action"
              label={isEditForm ? 'Save Changes' : 'Create Parent Company'}
              disabled={!dirty}
              type="submit"
              icon={!isEditForm ? <PlusIcon /> : null}
              iconPosition="left"
              size="small"
            />
          </div>
        )}
      />
      <div className={styles.container}>
        <div className={styles.form_details_container}>
          <Typography variant="subtitle-semibold" color={carterColors['text-900']}>
            Parent Company Details
          </Typography>
          <Grid container spacing={5}>
            <Grid item sm={12} md={6}>
              <Field label="Name" required>
                <CarterInput
                  data-testid="name"
                  id="name"
                  type="text"
                  error={Boolean(!!errors.name)}
                  placeholder="Enter a name for parent company"
                  name="name"
                  errorMessage={!!errors.name ? errors.name : ''}
                  value={values.name}
                  onChange={handleChange}
                />
              </Field>
            </Grid>
            <Grid item sm={12} md={6}>
              <div>
                <Field label="Custom ID (Optional)">
                  <CarterInput
                    data-testid="parent-name"
                    id="customId"
                    type="text"
                    disabled={!values.customize}
                    name="customId"
                    placeholder="Enter a custom ID"
                    value={values.customize ? values.customId || '' : ''}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={Boolean(values.customize && touched.customId && errors.customId)}
                    errorMessage={values.customize && touched.customId ? errors.customId || '' : ''}
                  />
                </Field>
                <div className={styles.custom_id_switch}>
                  <CarterSwitch
                    id="customize-Radio"
                    label="Custom ID"
                    variant="DEFAULT"
                    checked={values.customize}
                    onChange={({ target }) => {
                      setFieldValue('customize', target.checked);
                    }}
                    filled={false}
                  />
                </div>
              </div>
            </Grid>
          </Grid>
        </div>
      </div>
    </form>
  );
};

export default ParentCompanyForm;
