import { FormikHelpers, FormikProps } from 'formik';
import { UnifiedCampaignInput, Wallet } from 'types';
import { DateTimeType } from '@/lib/date-time-parser';
import { CampaignObjective } from '../../helpers/campaign-objectives.config';

export type UnifiedCampaignFormInput = Omit<UnifiedCampaignInput, 'startDate' | 'endDate'> & {
  id?: string;
  brandId?: string;
  currency?: string;
  endDate?: DateTimeType;
  isOptimize?: boolean;
  managers?: string[];
  mediaPlanId?: string;
  name?: string;
  objective?: CampaignObjective;
  startDate?: DateTimeType;
  timezone?: string;
  totalBudget?: number;
  campaignTotalBudget?: number;
  campaignWalletId?: string;
  campaignAllottedBudget?: number;
  hasAdItems?: boolean;
  ownerName?: string;
  userType?: string;
  brandName?: string;
  wallet?: Wallet;
};

export interface IUnifiedCampaignFormProvider {
  onSubmit?: (values: UnifiedCampaignFormInput, formikHelpers: FormikHelpers<UnifiedCampaignFormInput>) => void;
  onReset?: (values: UnifiedCampaignFormInput, formikHelpers: FormikHelpers<UnifiedCampaignFormInput>) => void;
  children: (props: FormikProps<UnifiedCampaignFormInput>) => React.ReactNode;
}
