import { DspAccountInsertInput } from 'types';

export type DspAccountFormInput = DspAccountInsertInput & {
  allowAllBrands?: boolean;
  isCarterAdAccount?: boolean;
  logoUrl?: string;
};
