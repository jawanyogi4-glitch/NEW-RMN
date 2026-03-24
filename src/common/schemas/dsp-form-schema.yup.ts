import * as yup from 'yup';

export const dspFormSchema = yup.object().shape({
  name: yup.string().required('Please Enter Ad Item Name'),
  pageUrl: yup.string().required('Please Enter Page URL'),
  address: yup.string().required('Please Enter Address'),
  city: yup.string().required('Please Enter City'),
  region: yup.string().required('Please Enter Region'),
  country: yup.string().required('Please Enter Country'),
});
