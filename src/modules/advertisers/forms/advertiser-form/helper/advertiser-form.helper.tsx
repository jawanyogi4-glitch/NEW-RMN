import { AdvertiserInput, StatusType } from 'types';
import { ADVERTISER_TYPES } from '@/common/picker-options';

export type AdvertiserFormType = Omit<AdvertiserInput, 'accountId' | 'type' | 'parentCompanyId'> & {
  type: typeof ADVERTISER_TYPES;
  publisherSharePerc?: string | number;
  parentCompanyId: string;
  parentCompanyName?: string;
  isRevenueSharingEnabled: boolean;
};

export const INITIAL_ADVERTISER_FORM_VALUES: AdvertiserFormType = {
  name: '',
  customId: '',
  parentCompanyId: '',
  parentCompanyName: '',
  domains: [],
  isRevenueSharingEnabled: false,
  publisherSharePerc: undefined,
  type: [],
  status: StatusType.Active,
};
