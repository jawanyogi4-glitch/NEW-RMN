import React from 'react';
import { Button } from 'shyftlabs-dsl';
import { YieldGroupInput } from 'types';
import { useRouter } from 'next/router';
import { FormLayout } from '@/layouts/form-layout/form-layout.component';
import YieldService from '@/services/yield/yield.service';
import ROUTES from '@/common/routes';
import { showAlert } from '@/redux/actions';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { IProgressPanel } from '@/layouts/form-layout/components/progress-panel/progress-panel.component';
import logger from '@/common/logger';
import { getYieldProgressArray } from '../../yield-helpers/yield-helpers.helper';
import YieldBudget from './budget/yield-budget.component';
import YieldConfiguration from './configuration/yield-configuration.component';
import YieldFormProvider from './context/yield-form.provider';
import YieldTargetingForm from './yield-targeting/yield-targeting.component';
import styles from './create-yield.module.scss';

const CreateYield: NextPageWithLayout = () => {
  const router = useRouter();
  const yieldId = router.query?.id as string;
  const yieldService = new YieldService();

  const handleYieldSubmit = async (values: YieldGroupInput) => {
    try {
      let yieldIdToRedirect = yieldId;
      if (yieldId) {
        await yieldService.updateYieldGroup({
          id: yieldId,
          input: values,
        });
        showAlert({ title: 'Yield Group Updated Successfully!', variant: 'success' });
      } else {
        const response = await yieldService.createYieldGroup(values);
        yieldIdToRedirect = response?.createYieldGroup.id as string;
        showAlert({ title: 'Yield Group Created Successfully!', variant: 'success' });
      }
      router.replace(`${ROUTES.YIELD.GROUP}/${yieldIdToRedirect}`);
    } catch (error) {
      logger.error(error);
    }
  };

  return (
    <YieldFormProvider onSubmit={handleYieldSubmit}>
      {({ values, isValid, dirty }) => (
        <FormLayout
          pageTitle={values.name}
          backTitle="Yield Group Overview"
          ActionComponent={() => (
            <>
              <Button
                size="small"
                variant="text-only"
                label="Discard"
                onClick={() => {
                  router.back();
                }}
              />
              <Button
                size="small"
                label={yieldId ? 'Update' : 'Configure'}
                disabled={!dirty || !isValid}
                type="submit"
              />
            </>
          )}
          progressConfigs={getYieldProgressArray(values) as IProgressPanel}
        >
          <div className={styles.container}>
            <YieldConfiguration />
            <YieldBudget />
            <YieldTargetingForm />
          </div>
        </FormLayout>
      )}
    </YieldFormProvider>
  );
};

CreateYield.getLayout = page => <DataLayout title="Yield Group">{page}</DataLayout>;

export default CreateYield;
