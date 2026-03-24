import { AdItemType } from 'types';
import * as yup from 'yup';

const ERROR_MESSAGES = {
  NAME: 'Please enter name for creative',
  TEMPLATE: 'Please select a template for creative',
  CONTENT: 'Media is missing for Creative',
  PRODUCT_SELECTION: {
    MIN: 'Please select at least 1 product item',
    MAX: 'Only 1 product item can be linked',
    REQUIRED: 'Product selection is required',
  },
  DURATION: {
    TYPE: 'Please enter duration in seconds only',
    REQUIRED: 'Please enter duration',
  },
  AD_SIZE: 'Please select ad size',
  VARIABLE: `Native Fixed creative type requires a variable, but this template doesn't have one`,
  SKIP_TIME: 'Please enter time in mm:ss format',
  COMPANION_AD: {
    REQUIRED: 'Please select companion Ad',
  },
};

const nativeFixedSchema = yup.object().shape({
  templateId: yup.string().required(ERROR_MESSAGES.TEMPLATE),
  variable: yup.array().when('templateId', {
    is: (val: string) => typeof val === 'string' && val.trim() !== '',
    then: schema => schema.min(1, ERROR_MESSAGES.VARIABLE).required(ERROR_MESSAGES.VARIABLE),
  }),
  productsRequired: yup.bool(),
  productIdList: yup
    .array()
    .nullable()
    .when('productsRequired', {
      is: true,
      then: schema =>
        schema.min(1, ERROR_MESSAGES.PRODUCT_SELECTION.MIN).required(ERROR_MESSAGES.PRODUCT_SELECTION.REQUIRED),
    }),
});

const nativeDynamicSchema = yup.object().shape({
  templateId: yup.string().required(ERROR_MESSAGES.TEMPLATE),
  productIdList: yup.array().nullable(),
});

const productAdSchema = yup.object().shape({
  productIdList: yup
    .array()
    .min(1, ERROR_MESSAGES.PRODUCT_SELECTION.MIN)
    .required(ERROR_MESSAGES.PRODUCT_SELECTION.REQUIRED),
});

const displayAdSchema = yup.object().shape({
  adSize: yup.string().required(ERROR_MESSAGES.AD_SIZE),
  contentUrl: yup.string().required(ERROR_MESSAGES.CONTENT),
});

const videoAdSchema = yup.object().shape({
  contentUrl: yup.string().required(ERROR_MESSAGES.CONTENT),
  duration: yup.number().typeError(ERROR_MESSAGES.DURATION.TYPE).required(ERROR_MESSAGES.DURATION.REQUIRED),
  skipAllowed: yup.boolean(),
  skipTime: yup.string().when('skipAllowed', {
    is: true,
    then: schema => schema.matches(/[0-5][0-9]:[0-5][0-9]/, ERROR_MESSAGES.SKIP_TIME),
  }),
  companionAd: yup.boolean(),
  companionAdType: yup.string().when('companionAd', {
    is: true,
    then: schema => schema.required(ERROR_MESSAGES.COMPANION_AD.REQUIRED),
  }),
  companionMetadata: yup
    .object()
    .nullable()
    .when('companionAdType', {
      is: AdItemType.Display,
      then: schema => schema.concat(displayAdSchema),
    })
    .when('companionAdType', {
      is: AdItemType.NativeFixed,
      then: schema => schema.concat(nativeFixedSchema),
    })
    .when('companionAdType', {
      is: AdItemType.NativeDynamic,
      then: schema => schema.concat(nativeDynamicSchema),
    }),
  productIdList: yup
    .array()
    .nullable()
    .when('companionAdType', {
      is: AdItemType.Product,
      then: schema =>
        schema
          .min(1, ERROR_MESSAGES.PRODUCT_SELECTION.MIN)
          .max(1, ERROR_MESSAGES.PRODUCT_SELECTION.MAX)
          .required(ERROR_MESSAGES.PRODUCT_SELECTION.REQUIRED),
    })
    .when('companionAdType', {
      is: AdItemType.NativeFixed,
      then: schema =>
        schema.when('productsRequired', {
          is: true,
          then: newSchema =>
            newSchema.min(1, ERROR_MESSAGES.PRODUCT_SELECTION.MIN).required(ERROR_MESSAGES.PRODUCT_SELECTION.REQUIRED),
        }),
    }),
});

const getTypeSpecificSchema = (sizeType: AdItemType) => {
  switch (sizeType) {
    case AdItemType.NativeFixed:
      return nativeFixedSchema.fields;
    case AdItemType.NativeDynamic:
      return nativeDynamicSchema.fields;
    case AdItemType.Product:
      return productAdSchema.fields;
    case AdItemType.Display:
      return displayAdSchema.fields;
    case AdItemType.Video:
      return videoAdSchema.fields;
    default:
      return {};
  }
};

export const creativeSchema = yup.lazy(values =>
  yup.object().shape({
    name: yup.string().required(ERROR_MESSAGES.NAME),
    ...getTypeSpecificSchema(values.sizeType),
  }),
);
