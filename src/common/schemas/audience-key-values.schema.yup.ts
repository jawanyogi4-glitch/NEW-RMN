import * as yup from 'yup';

export const AUDIENCE_KEY_VALUES_SCHEMA = yup.object().shape({
  name: yup.string().required('Name is required'),
  targetingKey: yup.string().required('Targeting key is required'),
  type: yup.string().required('Value type is required'),
  values: yup.string().required('Value details are required'),
});
