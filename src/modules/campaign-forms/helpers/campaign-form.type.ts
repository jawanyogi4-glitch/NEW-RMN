import { FormikHelpers, FormikProps } from 'formik';
import { CampaignInput } from 'types';

export type CampaignFormInput = CampaignInput & { advertiserName?: string; ownerName?: string };

export interface ICampaignFormProvider {
  onSubmit?: (values: CampaignInput, formikHelpers: FormikHelpers<CampaignFormInput>) => void;
  onReset?: (values: CampaignFormInput, formikHelpers: FormikHelpers<CampaignFormInput>) => void;
  children: (props: FormikProps<CampaignFormInput>) => React.ReactNode;
}
