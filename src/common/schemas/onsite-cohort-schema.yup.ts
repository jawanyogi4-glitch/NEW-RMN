import * as yup from 'yup';
import { AudienceType } from '@/models';
import { CHARACTER_LIMIT } from '@/common/constants';

export const onsiteCohortSchema = yup.object().shape({
  cohortName: yup
    .string()
    .max(256, 'Audience name can not exceed 256 characters')
    .required('Audience name is required'),
  description: yup.string().max(1000, `Description ${CHARACTER_LIMIT.textAreaMax}`),
  sourceType: yup.string().required('Source type is required'),

  //Access control validations
  advertiserList: yup
    .array()
    .ensure()
    .when('isOpenToAll', {
      is: false,
      then: schema => schema.min(1, 'Please select at least one advertiser').required('Please select advertiser.'),
    }),

  //CSV source validations
  uploadedFileUrl: yup.string().when('sourceType', {
    is: AudienceType.CSV,
    then: schema => schema.required('Audience file is required'),
  }),

  //Dynamic source validations
  reactflowJson: yup.mixed().when('sourceType', {
    is: AudienceType.DYNAMIC,
    then: schema => schema.required('Conditions are required'),
  }),

  //Combination source type validations
  segment1: yup.string().when('sourceType', {
    is: AudienceType.COMBINATION,
    then: schema => schema.required('Audience 1 is required'),
  }),
  operation: yup.string().when('sourceType', {
    is: AudienceType.COMBINATION,
    then: schema => schema.required('Operation is required'),
  }),
  segment2: yup.string().when('sourceType', {
    is: AudienceType.COMBINATION,
    then: schema => schema.required('Audience 2 is required'),
  }),

  //Schedule validations
  scheduleHours: yup.string().when('sourceType', {
    is: !AudienceType.CSV,
    then: schema => schema.required('Schedule hour is required'),
  }),
  timezone: yup.string().when('sourceType', {
    is: !AudienceType.CSV,
    then: schema => schema.required('Timezone is required'),
  }),
});

export const sourceNodeSchema = yup.object().shape({
  source: yup.mixed().required('source is required'),
  sourceTable: yup.mixed().required('source table is required'),
});

export const filterNodeSchema = yup.object().shape({
  columnName: yup.mixed().required('column name is required'),
  condition: yup.mixed().required('condition name is required'),
  inputValue: yup.mixed().required('Input value for filter is required'),
});
