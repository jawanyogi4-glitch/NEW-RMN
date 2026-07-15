import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import useSWR from 'swr';
import { useFormikContext } from 'formik';
import { useCampaignDetails } from '@/modules/social-campaign-forms/contexts/campaign-details.provider';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { ChevronRightIcon as ChevronRight } from '@/lib/icons';
import { UnifiedAdItemFormInput } from '../../../../helper/social-ad-item-form-types';
import { IFormSectionProps } from '../../ad-item-form.component';
import UnifiedAdItemPacingForm from './unified-ad-item-pacing-form/unified-ad-item-pacing-form.component';
import UnifiedAdItemBudgetForm from './unified-ad-item-budget-form/unified-ad-item-budget-form.component';
import styles from './unified-ad-item-budget-bidding-form.module.scss';
import UnifiedAdItemBidStrategyForm from './unified-ad-item-bid-strategy-form/unified-ad-item-bid-strategy-form.component';

const UnifiedAdItemBudgetBiddingForm: React.FC<IFormSectionProps> = props => {
  const { onValidate, onNavigateNext, validationErrors = [] } = props;
  const configService = useMemo(() => new UnifiedCampaignService(), []);
  const { campaign } = useCampaignDetails();
  const { values } = useFormikContext<UnifiedAdItemFormInput>();

  const hasValidationErrors = useMemo(() => {
    return validationErrors && validationErrors.length > 0;
  }, [validationErrors]);

  const { data: configData } = useSWR(
    {
      key: 'budget-config-details',
    },

    () =>
      configService.findOffsiteCampaignConfig({
        channels: Array.from(new Set(values.adAccounts?.map(adAccount => adAccount?.dspCode).filter(Boolean) ?? [])),
        requestedFields: ['bid_strategy', 'budget_pacing', 'bid_strategy_goal'],
        sort: '+rank',
        context: [
          {
            fieldName: 'campaign_objective',
            values: campaign?.objective ? [campaign.objective] : [],
          },
          {
            fieldName: 'ad_type',
            values: values?.adTypes ? values.adTypes : [],
          },
        ],
      }),
  );

  const handleSaveAndProceed = async () => {
    if (onValidate) {
      const isValid = await onValidate();
      if (isValid) {
        onNavigateNext?.();
      }
    }
  };
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="h2-semibold" color={carterColors['text-900']}>
          Budget & Bidding
        </Typography>
        <Typography variant="body-regular" color={carterColors['text-600']}>
          Set how much to spend and how to bid. Your bid strategy here overrides the campaign-level objective for this
          ad item.
        </Typography>
      </div>
      <UnifiedAdItemBidStrategyForm configData={configData} />
      <UnifiedAdItemBudgetForm />
      <UnifiedAdItemPacingForm configData={configData} />

      <div className={styles.navigate_to_next}>
        <Button
          icon={<ChevronRight color={hasValidationErrors ? carterColors['grey-600'] : carterColors['brand-600']} />}
          variant="tertiary"
          label="Save & Proceed"
          disabled={hasValidationErrors}
          onClick={handleSaveAndProceed}
        />
      </div>
    </div>
  );
};

export default UnifiedAdItemBudgetBiddingForm;
