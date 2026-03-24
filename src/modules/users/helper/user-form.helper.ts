import { BrandSelectionOption } from '@/components/brand-selection';

export type UserFormInput = {
  firstName: string;
  lastName: string;
  email: string;
  timeZoneName: string;
  userType: string;
  selectedBrands: Array<BrandSelectionOption>;
  roleType: string;
  permissions: any;
  allowAllAdvertisers: boolean;
};
