import * as yup from 'yup';

const ERROR_MESSAGE = {
  name: 'Please enter yield group name',
  dealType: 'Please select Deal Type',
  adType: 'Please select Ad Type',
  adTagIds: {
    min: 'Please select at least (1) Ad Tag',
    required: 'Please select Ad Tag',
  },
  bidType: 'Please select a Bid type',
  priority: 'Please select a Priority',
  linkedSSPIds: {
    min: 'Please select at least (1) SSP to link',
    required: 'Please select SSP to link',
  },
  floorPrice: {
    valid: 'Please enter a valid Floor Price',
    positive: 'Floor Price should be more than 0',
    required: 'Please enter Floor Price',
  },
  floorPriceCurrency: 'Please select Floor Price Currency',
};

export const yieldGroupSchema = yup.object().shape({
  name: yup.string().required(ERROR_MESSAGE.name),
  dealType: yup.string().required(ERROR_MESSAGE.dealType),
  adType: yup.string().required(ERROR_MESSAGE.adType),
  adTagIds: yup.array().min(1, ERROR_MESSAGE.adTagIds.min).required(ERROR_MESSAGE.adTagIds.required),
  bidType: yup.string().required(ERROR_MESSAGE.bidType),
  priority: yup.string().required(ERROR_MESSAGE.priority),
  linkedSSPIds: yup.array().min(1, ERROR_MESSAGE.linkedSSPIds.min).required(ERROR_MESSAGE.linkedSSPIds.required),
  floorPrice: yup
    .number()
    .typeError(ERROR_MESSAGE.floorPrice.valid)
    .min(0, ERROR_MESSAGE.floorPrice.positive)
    .required(ERROR_MESSAGE.floorPrice.required),
  floorPriceCurrency: yup.string().required(ERROR_MESSAGE.floorPriceCurrency),
});
