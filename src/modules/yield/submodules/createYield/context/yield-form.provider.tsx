import { Formik, FormikHelpers, FormikProps } from 'formik';
import { createContext, useContext, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { YieldGroupInput, YieldGroupResource } from 'types';
import { TYieldFormStatus, YieldFormInput } from '@/modules/yield/yield-helpers/yield.interface';
import { createYieldGroupInput, getYieldInputInitialValue } from '@/modules/yield/yield-helpers/yield-form.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import YieldService from '@/services/yield/yield.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { yieldGroupSchema } from '@/common/schemas/yield-group-schema.yup';

const YieldFormStatus = createContext<TYieldFormStatus>({
  isEditMode: false,
  isViewMode: false,
});

interface IYieldProvider {
  onSubmit?: (values: YieldGroupInput, formikHelpers: FormikHelpers<YieldFormInput>) => void;
  onReset?: (values: YieldFormInput, formikHelpers: FormikHelpers<YieldFormInput>) => void;
  children: (props: FormikProps<YieldFormInput>) => React.ReactNode;
}

const YieldProvider: React.FC<IYieldProvider> = props => {
  const { children, onReset, onSubmit = () => {} } = props;
  const router = useRouter();
  const yieldId = router.query.id as string;
  const yieldService = useMemo(() => new YieldService(), []);
  const { enableKeywordBroadMatch } = useConfigs();
  const { isAdvertiser } = useUser();

  const formRef = useRef<FormikProps<YieldFormInput>>(null);
  const [initialValues, setInitialValues] = useState<any>({});

  useSWR(
    { key: 'yield-details', isAdvertiser, yieldId, setInitialValues },
    payload => (payload.yieldId ? yieldService.getYieldGroupById({ id: payload.yieldId }) : undefined),
    {
      onSuccess: async response => {
        const iValues = await getYieldInputInitialValue(response?.yieldGroupById as YieldGroupResource, {
          isAdvertiser,
        });
        setInitialValues(iValues);
      },
    },
  );

  const isEditMode = router.pathname.includes('edit') && !!yieldId;
  const isViewMode = router.pathname.includes('view') && !!yieldId;

  const validateForm = (values: YieldFormInput, formikHelpers: FormikHelpers<YieldFormInput>) => {
    const payload = createYieldGroupInput(values, { enableKeywordBroadMatch });
    onSubmit(payload, formikHelpers);
  };

  return (
    <YieldFormStatus.Provider value={{ isEditMode, isViewMode }}>
      <Formik
        initialValues={initialValues}
        innerRef={formRef}
        validationSchema={yieldGroupSchema}
        enableReinitialize
        onReset={onReset}
        onSubmit={validateForm}
      >
        {children}
      </Formik>
    </YieldFormStatus.Provider>
  );
};

export const useYieldFormStatus = () => useContext(YieldFormStatus);

export default YieldProvider;
