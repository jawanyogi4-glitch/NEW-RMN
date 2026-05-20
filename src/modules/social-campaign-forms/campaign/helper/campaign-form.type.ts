import { FormikHelpers, FormikProps } from 'formik';
import { DateTimeType } from '@/lib/date-time-parser';
import { CampaignObjective } from '../../helpers/campaign-objectives.config';

export type UnifiedCampaignFormInput = {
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
  ownerName?: string;
  userType?: string;
  brandName?: string
};

export interface IUnifiedCampaignFormProvider {
  onSubmit?: (values: UnifiedCampaignFormInput, formikHelpers: FormikHelpers<UnifiedCampaignFormInput>) => void;
  onReset?: (values: UnifiedCampaignFormInput, formikHelpers: FormikHelpers<UnifiedCampaignFormInput>) => void;
  children: (props: FormikProps<UnifiedCampaignFormInput>) => React.ReactNode;
}
