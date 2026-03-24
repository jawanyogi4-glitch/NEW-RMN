import { Formik, FormikHelpers, FormikProps } from 'formik';
import { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { SupplySidePlatformInput } from 'types';
import { SSPFormInput } from '@/modules/yield/ssp-helpers/ssp.interface';
import YieldService from '@/services/yield/yield.service';
import {
  createSSPInputPayload,
  getSSPInputInitialValue,
  SSPFormInitialValues,
} from '@/modules/yield/ssp-helpers/ssp-form.helper';
import { SSP_INTEGRATION_SCHEMA } from '@/common/schemas/ssp-schema.yup';

interface ISSPFormProvider {
  onSubmit?: (values: SupplySidePlatformInput, formikHelpers: FormikHelpers<SSPFormInput>) => void;
  onReset?: (values: SSPFormInput, formikHelpers: FormikHelpers<SSPFormInput>) => void;
  children: (props: FormikProps<SSPFormInput>) => React.ReactNode;
}

const SSPFormProvider: React.FC<ISSPFormProvider> = props => {
  const { children, onReset, onSubmit = () => {} } = props;
  const router = useRouter();
  const sspId = router.query?.id as string;
  const yieldService = useMemo(() => new YieldService(), []);

  const formRef = useRef<FormikProps<SSPFormInput>>(null);
  const [initialValues, setInitialValues] = useState<SSPFormInput>(SSPFormInitialValues);

  useSWR(
    { key: 'ssp-details', sspId, setInitialValues },
    payload => (payload.sspId ? yieldService.getSSPGroupById({ id: payload.sspId }) : undefined),
    {
      onSuccess: response => {
        const iValues = getSSPInputInitialValue(response?.supplySidePlatformById);
        setInitialValues(iValues);
      },
    },
  );

  const validateForm = (values: SSPFormInput, formikHelpers: FormikHelpers<SSPFormInput>) => {
    const payload = createSSPInputPayload(values);
    onSubmit(payload, formikHelpers);
  };

  return (
    <Formik
      initialValues={initialValues}
      innerRef={formRef}
      enableReinitialize
      validationSchema={SSP_INTEGRATION_SCHEMA}
      onReset={onReset}
      onSubmit={validateForm}
    >
      {children}
    </Formik>
  );
};

export default SSPFormProvider;
