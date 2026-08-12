import * as yup from 'yup';
import { AdServeType, SlotType } from 'types';
import { AudienceType } from '@/models';
import { EMAIL_PATTERN, PASSWORD_PATTERN, CHARACTER_LIMIT } from './constants';


export const loginSchema = yup.object().shape({
  username: yup.string().matches(EMAIL_PATTERN, 'Please enter valid email').required('Please enter your email'),
  password: yup.string().required('Please enter your password'),
  rememberMe: yup.boolean(),
});

export const forgotPasswordSchema = yup.object().shape({
  username: yup.string().matches(EMAIL_PATTERN, 'Please enter valid email').required('Please enter your email'),
});

export const passwordSchema = yup.object().shape({
  password: yup
    .string()
    .required('Please enter password')
    .min(10, 'Password should have at least 10 characters')
    .matches(PASSWORD_PATTERN.hasCapital, 'Please enter at least one uppercase letter')
    .matches(PASSWORD_PATTERN.hasLowercase, 'Please enter at least one lowercase letter')
    .matches(PASSWORD_PATTERN.hasSpecial, 'Please enter at least one special character')
    .matches(PASSWORD_PATTERN.hasNumber, 'Please enter at least one number'),
  confirmPassword: yup
    .string()
    .required('Please re-enter password')
    .oneOf([yup.ref('password')], 'Passwords does not match'),
});

export const addNewUserSchema = yup.object().shape({
  firstName: yup.string().max(256, `First name ${CHARACTER_LIMIT.inputMax}`).required('First Name is required'),
  lastName: yup.string().max(256, `Last name ${CHARACTER_LIMIT.inputMax}`).required('Last Name is required'),
  email: yup
    .string()
    .max(256, `Email ${CHARACTER_LIMIT.inputMax}`)
    .matches(EMAIL_PATTERN, 'Please enter valid email')
    .required('Email is required'),
  userType: yup.string().required(),
  selectedBrands: yup.array().when('allowAllAdvertisers', {
    is: false,
    then: yup.array().min(1, 'At least one option must be selected').required(),
  }),
  timeZoneName: yup.string().required('Timezone is required'),
  allowAllAdvertisers: yup.boolean().required(),
  roleType: yup.string().required(),
  permissions: yup.object().required(),
});

export const addTeamSchema = yup.object().shape({
  name: yup.string().max(256, `Team name ${CHARACTER_LIMIT.inputMax}`).required('Team  name is required'),
  userIdList: yup.array().min(1, 'At least one user must be selected').required(),
});

export const addAudienceKeyValuesSchema = yup.object().shape({
  keyName: yup.string().required('Key name is required'),
  targetKey: yup.string().required('Targeting key is required'),
  valueType: yup.string().required('Value type is required'),
  valueDetails: yup.string().required('Value details are required'),
});

export const campaignSchema = yup.object().shape({
  name: yup.string().max(256, `Campaign name ${CHARACTER_LIMIT.inputMax}`).required('Campaign name is required'),
  advertiserId: yup
    .object()
    .shape({
      label: yup.string(),
      value: yup.string().required('Advertiser is required'),
    })
    .typeError('Advertiser is required')
    .required('Advertiser is required'),
});


export const addPlacementSchema = yup.object().shape({
  name: yup.string().max(256, `Placement name ${CHARACTER_LIMIT.inputMax}`).required('Placement name is required'),
  platformId: yup.string().required('Platform is required'),
  slotType: yup.string().required('Slot Type is required'),
  adSlotIds: yup.array(),
  adSlotItems: yup.array(),
});

export const editPlacementSchema = yup.object().shape({
  name: yup.string().required('Placement name is required'),
  platformId: yup.string().required('Platform is required'),
  adSlotIds: yup.array(),
});

export const globalSettingSchema = yup.object().shape({
  serverName: yup.array().min(1, 'At least one option must be selected').required(),
  timezone: yup.array().min(1, 'At least one option must be selected').required('Please select timezone'),
  language: yup.array().min(1, 'At least one option must be selected').required('Please select language'),
  currency: yup.array().min(1, 'At least one option must be selected').required('Please select currency'),
  location: yup.array().min(1, 'At least one option must be selected').required('Please select location'),
});

export const ipWhitelistingSchema = yup.object().shape({
  ipWhitelisting: yup.string().required('IP whitelisting is required'),
});
const FILE_SIZE = 160 * 1024;
const SUPPORTED_FORMATS = ['image/jpg', 'image/jpeg', 'image/gif', 'image/png'];
export const addServiceTicketSchema = yup.object().shape({
  subject: yup.string().required('Subject is required'),
  details: yup.string().min(20, 'Please enter min 20 char').required('Details is required'),
  file: yup
    .mixed()
    .required('A file is required')
    .test('fileSize', 'File too large', value => value && value.size <= FILE_SIZE)
    .test('fileFormat', 'Unsupported Format', value => value && SUPPORTED_FORMATS.includes(value.type)),
});

export const addCohortSchemaV1 = yup.object().shape({
  name: yup.string().max(256, 'Audience name can not exceed 256 characters').required('Cohort name is required'),
  uploadedFileUrl: yup.string().required('Cohort file is required'),
  description: yup.string().max(1000, `Description ${CHARACTER_LIMIT.textAreaMax}`),
  advertiserList: yup
    .array()
    .ensure()
    .when('isOpenToAll', {
      is: false,
      then: schema => schema.min(1, 'Please select at least one advertiser').required('Please select advertiser.'),
    }),
});

export const addCohortSchemaV2 = yup.object().shape({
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

export const addAdUnitSchema = yup.object().shape({
  name: yup
    .string()
    .min(1, 'Must have at least one character')
    .max(256, `Ad unit name ${CHARACTER_LIMIT.inputMax}`)
    .required('Ad unit name is required'),
  platformId: yup.string().required('Platform type is required'),
  slotType: yup.string().oneOf(Object.values(SlotType)).required('Ad unit type is required.'),
  adWidth: yup.number().when('slotType', {
    is: SlotType.Display,
    then: schema => schema.required('Must input ad size width'),
  }),
  adHeight: yup.number().when('slotType', {
    is: SlotType.Display,
    then: schema => schema.required('Must input ad size height'),
  }),
  pageType: yup.string().required('Page type is required.'),
  placementIds: yup.array().of(yup.string()),
  placements: yup.array().of(
    yup.object().shape({
      label: yup.string(),
      value: yup.string(),
    }),
  ),
  roadblockEligible: yup.boolean(),
  advertiserIds: yup.array().of(yup.string()),
  advertisers: yup.array().of(
    yup.object().shape({
      label: yup.string(),
      value: yup.string(),
    }),
  ),
  targetWindow: yup.string().oneOf(['default', 'blank_'], 'Must select one value for target window.'),
  adServeType: yup.string().oneOf(Object.values(AdServeType)),
  floorPrice: yup
    .mixed()
    .test(
      'is-valid-number',
      'Floor price must be a valid number and cannot be less than 0',
      value => value === null || !isNaN(parseFloat(value)),
    )
    .test('greater-than-limit', 'Floor price must be $999 or less', value => parseFloat(value) <= 999)
    .test('decimal-places', 'Floor price can have at most two decimal places', value => {
      if (value === null || value === undefined || value === '') return true;
      // Allow integers or decimals with up to 2 digits after the dot
      return /^\d+(\.\d{1,2})?$/.test(value.toString());
    }),
  preview: yup.boolean(),
  tileNumber: yup
    .string()
    .when('slotType', {
      is: SlotType.Product,
      then: schema =>
        schema.test(
          'Input Tile validation',
          'Invalid format. Please provide comma-separated values with unique individual numbers',
          val => {
            if (!val) {
              return true;
            }
            const isValid = val.split(',').every((item, index, arr) => {
              if (Number.isNaN(item)) {
                return false;
              }
              const isDecimal = Number(item) - Math.floor(Number(item)) === 0;
              if (!isDecimal) {
                return false;
              }
              if (arr.indexOf(item) !== index) {
                return false;
              }
              return !!item;
            });
            return isValid;
          },
        ),
    })
    .test('tile-num-greater-than-max', 'Invalid tile number input. Cannot be greater than 99.', val => {
      if (!val) {
        return true;
      }
      const isValid = val.split(',').every(item => {
        if (Number.isNaN(item)) {
          return false;
        }
        if (item.length > 2) {
          return false;
        }
        return !!item;
      });
      return isValid;
    }),
});
