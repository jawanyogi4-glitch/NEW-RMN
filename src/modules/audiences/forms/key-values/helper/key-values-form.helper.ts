import { useFormik } from 'formik';
import { AudienceTargetKeyValuesInput, StatusType } from 'types';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { useMemo, useState } from 'react';
import { showSnackbar } from 'carter-dsl';
import AudienceService from '@/services/audience/audience.service';
import { AUDIENCE_KEY_VALUES_SCHEMA } from '@/common/schemas/audience-key-values.schema.yup';
import ROUTES from '@/common/routes';
import { handleNavigateBack } from '@/common/routing-helper';
import logger from '@/common/logger';

type KeyValuesFormInput = Omit<AudienceTargetKeyValuesInput, 'values'> & { values: string };

export const useKeyValuesFormHelper = () => {
  const router = useRouter();
  const id = router.query.id as string;
  const audienceService = useMemo(() => new AudienceService(), []);

  const [initialValues, setInitialValues] = useState<KeyValuesFormInput>({
    name: '',
    targetingKey: '',
    type: '',
    values: '',
    status: StatusType.Active,
  });

  const navigateBack = () => {
    handleNavigateBack(router, ROUTES.AUDIENCE.KEY_VALUES);
  };

  const formInput = useFormik<KeyValuesFormInput>({
    initialValues,
    enableReinitialize: true,
    validationSchema: AUDIENCE_KEY_VALUES_SCHEMA,
    onSubmit: async formValues => {
      try {
        const payload: AudienceTargetKeyValuesInput = {
          name: formValues.name,
          targetingKey: formValues.targetingKey,
          status: formValues.status,
          type: formValues.type,
          values: formValues.values.split(',').filter(Boolean),
        };
        if (id) {
          await audienceService.updateKeyValue({ id, audienceTargetKeyValuesInput: payload });
          showSnackbar({
            message: 'Key/Value Updated Successfully',
            type: 'success',
          });
        } else {
          await audienceService.createKeyValue({ audienceTargetKeyValuesInput: payload });
          showSnackbar({
            message: 'Key/Value Created Successfully',
            type: 'success',
          });
        }
        navigateBack();
      } catch (error) {
        logger.error(error);
      }
    },
  });

  useSWR(
    id
      ? {
          key: 'key-values-form-data',
          id,
        }
      : undefined,
    payload => (payload.id ? audienceService.getKeyValuesById({ id: payload.id }) : undefined),
    {
      onSuccess: response => {
        if (response?.data?.audienceTargetKeyValuesById) {
          const prevValues: KeyValuesFormInput = {
            name: response.data.audienceTargetKeyValuesById.name,
            targetingKey: response.data.audienceTargetKeyValuesById.targetingKey,
            type: response.data.audienceTargetKeyValuesById.type,
            values: response.data.audienceTargetKeyValuesById.values.join(','),
            status: response.data.audienceTargetKeyValuesById.status || StatusType.Active,
          };
          setInitialValues(prevValues);
        }
      },
    },
  );

  return {
    formInput,
    navigateBack,
    isEditMode: !!id,
  };
};
