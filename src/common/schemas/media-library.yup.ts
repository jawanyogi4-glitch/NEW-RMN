import * as yup from 'yup';

const MESSAGE = {
  MAX_LENGTH: 'Asset name can not exceed 256 characters.',
  NAME_REQUIRED: 'Asset name is required',
  BRAND_REQUIRED: 'Brand is required',
};
export const mediaLibrarySchema = yup.object().shape({
  name: yup.string().max(256, MESSAGE.MAX_LENGTH).required(MESSAGE.NAME_REQUIRED),
  advertiserId: yup.string().required(MESSAGE.BRAND_REQUIRED),
});
