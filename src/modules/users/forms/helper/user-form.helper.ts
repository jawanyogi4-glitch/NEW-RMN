import { PermissionManagementInput, UserAdvancedInput, UserInput } from 'types';
import { BrandSelectionOption } from './user-brand-selection.types';
import { PERMISSIONS } from './user-roles-permissions.helper';

export type UserFormInput = Pick<
  UserInput,
  'firstName' | 'lastName' | 'email' | 'userType' | 'roleType' | 'allowAllAdvertisers'
> & {
  timeZoneName: NonNullable<UserInput['timeZoneName']>;
  selectedBrands: BrandSelectionOption[];
  permissions: PERMISSIONS;
};

export type UserSubmitInput = Pick<
  UserAdvancedInput,
  | 'accountId'
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'userType'
  | 'roleType'
  | 'timeZoneName'
  | 'allowAllAdvertisers'
  | 'acceptedTermsAndConditions'
> & {
  permissions: PermissionManagementInput[] | null;
  advertiserAccess: NonNullable<UserAdvancedInput['advertiserAccess']> | null;
};

export type AdvertiserMappingItem = {
  id: string;
  advertiserName: string;
};
