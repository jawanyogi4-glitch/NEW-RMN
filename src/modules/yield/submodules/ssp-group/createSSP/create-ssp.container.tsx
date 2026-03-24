import React, { useMemo } from 'react';
import { CarterSelect, carterColors, Typography, CarterInput, Button } from 'shyftlabs-dsl';
import { PlusIcon } from 'lucide-react';
import { useRouter } from 'next/router';
import { FieldArray, Form } from 'formik';
import { SupplySidePlatformInput } from 'types';
import PageHeader from '@/components/page-header/page-header.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import Field from '@/components/field/field.component';
import { colors } from '@/lib/material-ui/theme';
import { SSP_DEAL_OPTIONS } from '@/common/picker-options';
import { SSPSiteDefaultValue } from '@/modules/yield/ssp-helpers/ssp-form.helper';
import usePlatform from '@/contexts/platform/platform.hook';
import YieldService from '@/services/yield/yield.service';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import styles from './create-ssp.module.scss';
import SSPFormProvider from './context/ssp-form.provider';
import SSPSiteRow from './ssp-site-row/ssp-site-row.component';

const CreateSSPForm: NextPageWithLayout = () => {
  const router = useRouter();
  const sspId = router.query?.id as string;
  const platFormList = usePlatform({ silent: true });
  const yieldService = useMemo(() => new YieldService(), []);

  const handleFormSubmit = async (payload: SupplySidePlatformInput) => {
    try {
      await yieldService.updateSSPGroup({ id: sspId, input: payload });
      showAlert({ title: 'SSP Configured successfully', variant: 'success' });
      router.back();
    } catch (error) {
      logger.error(error);
    }
  };

  return (
    <SSPFormProvider onSubmit={handleFormSubmit}>
      {({ handleChange, setFieldValue, touched, errors, values, dirty }) => (
        <Form className={styles.container}>
          <PageHeader
            title={'SSP Integration Form'}
            ActionComponent={() => (
              <div className={styles.form_actions}>
                <Button label="Discard" variant="text-only" size="small" onClick={() => router.back()} />
                <Button disabled={!dirty} label="Save" type="submit" size="small" />
              </div>
            )}
          />
          <div className={styles.card_container}>
            <div className={styles.section}>
              <Typography variant="body-large-semibold">Configure SSP</Typography>
              <Typography variant="body-regular" color={carterColors['text-600']}>
                Supply Side Platform Details*.
              </Typography>
            </div>
            <div className={styles.section}>
              <Field label="SSP to be Integrated" required>
                <div className={styles.ssp_card}>
                  <Typography fontWeight="Semibold" color={colors.black500}>
                    {values.sspName}
                  </Typography>
                </div>
              </Field>
            </div>
            <div className={styles.section}>
              <Field label="SSP APIs">
                <div className={styles.ssp_card}>
                  {Number(values.sspApi?.length) > 0 ? (
                    <div className={styles.api_list}>
                      {values.sspApi?.map(item => (
                        <Typography fontWeight="Medium" color={carterColors['text-700']}>
                          {item}
                        </Typography>
                      ))}
                    </div>
                  ) : (
                    <Typography>No SSP APIs are available</Typography>
                  )}
                </div>
              </Field>
            </div>
            <div className={styles.divider} />
            <div className={styles.section}>
              <Field label="Deal Type" required errorMessage={touched.dealType && errors.dealType} fullWidth>
                <CarterSelect
                  options={SSP_DEAL_OPTIONS}
                  name="Deal Type"
                  placeholder="Deal Type"
                  width="50%"
                  value={values.dealType}
                  onChange={({ target }) => setFieldValue('dealType', target.value)}
                />
              </Field>
            </div>
            <div className={styles.section}>
              <Field
                label="SSP assigned Publisher ID (Optional)"
                fullWidth
                errorMessage={touched.publisherId && errors.publisherId}
              >
                <CarterInput id="publisherId" value={values.publisherId} width="50%" onChange={handleChange} />
              </Field>
            </div>
            <div className={styles.divider} />
            <FieldArray
              name="siteId"
              render={({ push, remove }) => (
                <div className={styles.site_id_container}>
                  <div className={styles.site_header}>
                    <div className={styles.half_item}>
                      <Typography>Site Address</Typography>
                    </div>
                    <div className={styles.half_item}>
                      <Typography>Platform</Typography>
                    </div>
                    <div className={styles.icon} />
                    <div className={styles.item}>
                      <Typography>SSP assigned Site ID</Typography>
                    </div>
                  </div>
                  <div className={styles.row_container}>
                    {values.siteId.map((item, index) => (
                      <SSPSiteRow platformList={platFormList} remove={remove} index={index} />
                    ))}
                  </div>
                  <div className={styles.add_site_btn}>
                    <Button
                      variant="secondary"
                      label="Add Site Fields"
                      iconPosition="left"
                      size="small"
                      icon={<PlusIcon />}
                      onClick={() => push(SSPSiteDefaultValue)}
                    />
                  </div>
                </div>
              )}
            />
          </div>
        </Form>
      )}
    </SSPFormProvider>
  );
};

CreateSSPForm.getLayout = page => {
  return <InternalLayout head={{ title: 'SSP Integration Form' }}>{page}</InternalLayout>;
};

export default CreateSSPForm;
