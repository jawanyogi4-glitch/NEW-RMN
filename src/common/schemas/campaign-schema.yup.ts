import * as yup from 'yup';

export const campaignSchema = yup.object().shape({
  name: yup
    .string()
    .max(300, 'Campaign name can not exceed more than 300 characters')
    .required('Campaign name is required'),
  advertiserId: yup.string().required('Advertiser is required').required('Advertiser is required'),
});
