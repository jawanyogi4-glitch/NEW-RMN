import { FormikHelpers } from 'formik';
import { DspAccountInsertInput } from 'types';

export type DspAccountFormInput = DspAccountInsertInput & {
  allowAllBrands?: boolean;
  isCarterAdAccount?: boolean;
  logoUrl?: string;
};

export interface IAdAccountProvider {
  children: React.ReactNode;
  onSubmit?: (values: DspAccountFormInput, formikHelpers: FormikHelpers<DspAccountFormInput>) => void;
  onReset?: (values: DspAccountFormInput, formikHelpers: FormikHelpers<DspAccountFormInput>) => void;
  channelCode?: string;
  editData?: any;
}
