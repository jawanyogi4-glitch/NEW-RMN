import { FormikHelpers } from 'formik';

export type DspAccountInput = {
  adAccountId: string;
  adAccountSecret: string;
  channelCode: string;
  logoUrl?: string;
  metadata?: {
    yahooAdvertiserId: string;
    instagramAccountId: string;
    facebookPageId: string;
    snapAdAccount: string;
    snapProfileId: string;
  };
  orgName: string;
  pixelId?: string;
  brandIds?: number[];
  seatId: string;
  seatDescription?: string;
};

export type DspAccountFormInput = DspAccountInput & {
  allowAllBrands?: boolean;
  isCarterAdAccount?: boolean;
};

export interface IAdAccountProvider {
  children: React.ReactNode;
  onSubmit?: (values: DspAccountFormInput, formikHelpers: FormikHelpers<DspAccountFormInput>) => void;
  onReset?: (values: DspAccountFormInput, formikHelpers: FormikHelpers<DspAccountFormInput>) => void;
  channelCode?: string;
  editData?: any;
}
