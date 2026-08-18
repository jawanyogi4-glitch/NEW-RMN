import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { FormikProvider, useFormik } from 'formik';
import { Button, PageHeader, showSnackbar } from 'carter-dsl';
import { Advertiser, AdvertiserInput } from 'types';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import { ADVERTISER_TYPES } from '@/common/picker-options';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { addAdvertiserSchema } from '@/common/schemas/advertiser-schema.yup';
import ROUTES from '@/common/routes';
import { handleNavigateBack } from '@/common/routing-helper';
import AdvertiserDetails from '../components/advertiser-details/advertiser-details.component';
import { AdvertiserFormType, INITIAL_ADVERTISER_FORM_VALUES } from '../helper/advertiser-form.helper';
import styles from './advertiser-form.module.scss';

const AdvertiserForm: NextPageWithLayout = () => {
  const router = useRouter();
  const advertiserId = router.query.id as string;
  const isEditForm = !!advertiserId;
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const [formInitialValues, setFormInitialValues] = useState<AdvertiserFormType>(INITIAL_ADVERTISER_FORM_VALUES);

  useSWR(
    { key: 'advertisers', advertiserId },
    payload => (payload.advertiserId ? advertiserService.getAdvertiserById(payload.advertiserId) : undefined),
    {
      onSuccess: response => {
        const advertiser = response?.advertiserById as Advertiser;
        if (advertiser) {
          const typeArray = advertiser.type ? advertiser.type.split(', ') : [];
          let type: typeof ADVERTISER_TYPES = [];
          if (typeArray) {
            type = ADVERTISER_TYPES.filter(option => typeArray.includes(option.value));
          }

          setFormInitialValues(prev => ({
            ...prev,
            name: advertiser?.name ?? '',
            type,
            domains: advertiser.domains ?? [],
            customId: advertiser?.customId ?? '',
            isRevenueSharingEnabled:
              advertiser.publisherSharePerc !== null && advertiser.publisherSharePerc !== undefined,
            publisherSharePerc: advertiser.publisherSharePerc?.toFixed(3) as number | undefined,
            status: advertiser.status ?? prev.status,
            parentCompanyId: advertiser.parentCompanyId ?? '',
            parentCompanyName: advertiser.parentCompanyName ?? '',
          }));
        }
      },
    },
  );

  const onSubmit = async (formValues: AdvertiserFormType) => {
    const { isRevenueSharingEnabled, ...values } = formValues;
    let isCompleted;
    delete values.parentCompanyName;
    const requestPayload: AdvertiserInput = {
      ...values,
      parentCompanyId: values.parentCompanyId ?? '',
      ...(isRevenueSharingEnabled && {
        publisherSharePerc: Number(values.publisherSharePerc),
      }),
      type: values.type.map(item => item.value).join(', '),
    };

    if (advertiserId) {
      const response = await advertiserService.updateAdvertiser({
        id: advertiserId,
        advertiser: requestPayload,
      });
      if (response?.data?.updateAdvertiser) {
        showSnackbar({
          message: 'Advertiser Updated Successfully',
          type: 'success',
          testId: 'advertiser-update-success-message',
        });
        isCompleted = true;
      }
    } else {
      const response = await advertiserService.createAdvertiser({
        advertiser: requestPayload,
      });
      if (response?.data?.createAdvertiser) {
        showSnackbar({ message: 'Advertiser Created Successfully', type: 'success' });
        isCompleted = true;
      }
    }
    if (isCompleted) {
      handleNavigateBack(router, ROUTES.ADVERTISERS.BASE);
    } else {
      showSnackbar({ message: 'Something Went Wrong!', type: 'error' });
    }
  };

  const formik = useFormik({
    initialValues: formInitialValues,
    enableReinitialize: true,
    validationSchema: addAdvertiserSchema,
    onSubmit,
  });

  const { dirty, isValid, handleSubmit } = formik;
  const pageTitle = isEditForm ? 'Edit Advertiser' : 'Create Advertiser';

  return (
    <FormikProvider value={formik}>
      <form className={styles.container} onSubmit={handleSubmit} noValidate>
        <PageHeader
          title={pageTitle}
          description={
            isEditForm
              ? 'Configure advertiser and set its category, revenue sharing, and parent company.'
              : 'Add a new advertiser with its category, revenue sharing, and parent company.'
          }
          onBack={() => router.back()}
          breadcrumbs={[{ label: 'Advertiser', href: ROUTES.ADVERTISERS.BASE }, { label: pageTitle }]}
          actions={
            <div className={styles.actions_container}>
              <Button type="button" variant="secondary" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button
                data-testid={isEditForm ? 'advertiser-save-changes-button' : 'advertiser-create-button'}
                type="submit"
                variant="primary"
                size="small"
                disabled={!isValid || !dirty}
              >
                {isEditForm ? 'Save Changes' : 'Create Advertiser'}
              </Button>
            </div>
          }
        />
        <AdvertiserDetails />
      </form>
    </FormikProvider>
  );
};

AdvertiserForm.getLayout = page => {
  return <InternalLayout head={{ title: 'Advertiser' }}>{page}</InternalLayout>;
};

export default AdvertiserForm;
