import { UnifiedCampaignInput } from 'types';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import { budgetMultiplyByHundred } from '@/common/social.helper';
import { UnifiedCampaignFormInput } from './campaign-form.type';

/** Builds an API-safe UnifiedCampaignInput from form state (no UI-only fields). */
export const buildUnifiedCampaignInputFromForm = (
  formValues: UnifiedCampaignFormInput,
  timeZone: string,
): UnifiedCampaignInput => {
  const payload: UnifiedCampaignInput = {
    name: formValues.name,
    brandId: formValues.brandId,
    objective: formValues.objective,
    isOptimize: formValues.isOptimize,
    timezone: formValues.timezone,
    currency: formValues.currency,
  };

  if (formValues.mediaPlanId) {
    payload.mediaPlanId = formValues.mediaPlanId;
  }

  if (formValues.managers?.length) {
    payload.managers = formValues.managers
      .map(manager => (typeof manager === 'string' ? manager : (manager as { id?: string }).id))
      .filter((id): id is string => Boolean(id));
  }

  if (formValues.wallet?.id) {
    payload.walletId = formValues.wallet.id;
  } else if (formValues.campaignWalletId) {
    payload.walletId = formValues.campaignWalletId;
  }

  if (formValues.totalBudget != null) {
    payload.totalBudget = budgetMultiplyByHundred(formValues.totalBudget);
  }

  if (formValues.startDate) {
    payload.startDate = DateUtils.getStartDateInUTC(formValues.startDate, timeZone);
  }

  if (formValues.endDate) {
    payload.endDate = DateUtils.getEndDateInUTC(formValues.endDate, timeZone);
  }

  return payload;
};
