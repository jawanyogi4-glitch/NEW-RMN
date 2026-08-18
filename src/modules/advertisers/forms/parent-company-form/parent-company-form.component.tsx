import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import useSWR from 'swr';
import { Button, PageHeader, SectionCard, TextField, Toggle, Typography, showSnackbar } from 'carter-dsl';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { addParentCompanySchema } from '@/common/schemas/advertiser-schema.yup';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import { PlusIcon, FileTextIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import { getTouchedFieldError } from '@/common/form-helper';
import { AdvertiserTabs } from '../../common/advertiser.common';
import { INITIAL_PARENT_COMPANY_VALUES, ParentCompanyFormInput } from './helper/parent-company-form.helper';
import styles from './parent-company-form.module.scss';

const ParentCompanyForm: NextPageWithLayout = () => {
  const router = useRouter();
  const randomId = useRef<string>();
  const parentCompanyId = router.query.id as string;
  const isEditForm = !!parentCompanyId;
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const [initialValues, setInitialValues] = useState<ParentCompanyFormInput>(INITIAL_PARENT_COMPANY_VALUES);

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
        showSnackbar({
          message: 'Parent company successfully updated!',
          type: 'success',
        });
      }
    } else {
      const response = await parentCompanyService.createParentCompany({
        parentCompany,
      });
      if (response.data?.createParentCompany?.id) {
        isCompleted = true;
        showSnackbar({
          message: 'Parent company successfully created!',
          type: 'success',
        });
      }
    }
    if (isCompleted) {
      router.back();
    } else {
      showSnackbar({
        message: 'Something went wrong',
        type: 'error',
      });
    }
  };

  const formik = useFormik<ParentCompanyFormInput>({
    initialValues,
    enableReinitialize: true,
    validationSchema: addParentCompanySchema,
    onSubmit,
  });

  const { errors, touched, values, dirty, handleChange, setFieldValue, handleBlur, handleSubmit } = formik;
  const nameError = getTouchedFieldError(touched, errors, 'name');
  const customIdError = values.customize ? getTouchedFieldError(touched, errors, 'customId') : undefined;
  const pageTitle = isEditForm ? 'Edit Parent Company' : 'Create Parent Company';

  return (
    <form className={styles.container} onSubmit={handleSubmit} noValidate>
      <PageHeader
        title={pageTitle}
        description={
          isEditForm
            ? 'Configure parent company and set its custom ID'
            : 'Add a Parent Company for a group of advertisers.'
        }
        onBack={() => router.back()}
        breadcrumbs={[
          { label: 'Advertiser', href: ROUTES.ADVERTISERS.BASE },
          { label: AdvertiserTabs.PARENT, href: `${ROUTES.ADVERTISERS.BASE}?tab=${AdvertiserTabs.PARENT}` },
          { label: pageTitle },
        ]}
        actions={
          <div className={styles.actions_container}>
            <Button type="button" variant="secondary" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button
              data-testid="continue-action"
              type="submit"
              variant="primary"
              size="small"
              startIcon={!isEditForm ? <PlusIcon /> : undefined}
              disabled={!dirty}
            >
              {isEditForm ? 'Save Changes' : 'Create Parent Company'}
            </Button>
          </div>
        }
      />

      <SectionCard icon={<FileTextIcon size={24} />} label="Parent Company">
        <div className={styles.details_row}>
          <TextField
            data-testid="name"
            id="name"
            name="name"
            value={values.name}
            onChange={handleChange}
            placeholder="Enter a name for parent company"
            label={{ label: 'Name', required: true }}
            validationState={nameError ? 'error' : 'none'}
            helperText={nameError}
          />
          <div>
            <TextField
              data-testid="parent-name"
              id="customId"
              name="customId"
              disabled={!values.customize}
              placeholder="Enter a custom ID"
              value={values.customize ? values.customId ?? '' : randomId.current ?? ''}
              onChange={handleChange}
              onBlur={handleBlur}
              label={{ label: 'Custom Advertiser Id' }}
              validationState={customIdError ? 'error' : 'none'}
              helperText={customIdError}
            />
            <div className={styles.toggle_row}>
              <Toggle
                id="customize-Radio"
                size="small"
                checked={!!values.customize}
                onCheckedChange={checked => setFieldValue('customize', checked)}
                aria-label="Custom ID"
              />
              <Typography variant="body-medium">Custom ID</Typography>
            </div>
          </div>
        </div>
      </SectionCard>
    </form>
  );
};

ParentCompanyForm.getLayout = page => {
  return <InternalLayout head={{ title: 'Parent Company' }}>{page}</InternalLayout>;
};

export default ParentCompanyForm;
