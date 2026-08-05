import { ParentCompanyInput } from 'types';

export type ParentCompanyFormInput = ParentCompanyInput & { customize?: boolean };

export const INITIAL_PARENT_COMPANY_VALUES: ParentCompanyFormInput = {
  name: '',
  customId: '',
  customize: false,
};
