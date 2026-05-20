import * as yup from 'yup';

export const offsiteCohortSchema = yup.object().shape({
  name: yup.string().max(256, 'Audience name can not exceed 256 characters').required('Audience name is required'),
  channels: yup.array().min(1, 'Please select at least one channel').required('Channel is required'),
  uploadedFileUrl: yup.string().required('Audience file is required'),
  advertiserList: yup
    .array()
    .ensure()
    .when('isOpenToAll', {
      is: false,
      then: schema => schema.min(1, 'Please select at least one advertiser').required('Please select advertiser.'),
    }),
});
