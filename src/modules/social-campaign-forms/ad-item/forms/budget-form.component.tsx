import { ChevronRight, Landmark } from 'lucide-react';
import useSWR from 'swr';
import { KeyboardEvent, useEffect, useMemo } from 'react';
import { useFormikContext } from 'formik';
import { Button, carterColors, CarterInput, CarterRadioGroup, Typography } from 'shyftlabs-dsl';
import { EnumDealType } from 'types';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import Field from '@/components/field/field.component';
import { getBaseNumberInputProps } from '@/layouts/social-form-layout/helper';
import styles from '../styles/social-ad-item-form.module.scss';
import InfoSupportTip from '../../common/info-support-tip/info-support-tip.component';
import { getUnifiedFieldsAndValues } from '../helper/social-ad-item-form.helper';
import { UnifiedAdItemFormInput } from '../helper/social-ad-item-form-types';
import { useAdItemFormStatus } from '../context/ad-item-status.provider';
import { IFormSectionProps } from '../components/ad-item-form.component';

const BudgetForm: React.FC<IFormSectionProps> = ({
  onValidate,
  onNavigateNext,
  validationErrors = [], // Default to empty array
}) => {
  const { touched, errors, values, handleChange, setValues, handleBlur } = useFormikContext<UnifiedAdItemFormInput>();
  const { isViewMode } = useAdItemFormStatus();
  const configService = useMemo(() => new UnifiedCampaignService(), []);

  const isPreferredDeal = values.dealType === EnumDealType.Pd;

  useEffect(() => {
    if (isPreferredDeal && values.dealDetail?.price && values.goalBid !== values.dealDetail.price) {
      setValues(prev => ({
        ...prev,
        goalBid: values.dealDetail?.price,
      }));
    }
  }, [isPreferredDeal, values.dealDetail?.price, values.goalBid, setValues]);

  const { data } = useSWR(
    {
      key: 'budget-config-details',
    },
    () =>
      configService.findOffsiteCampaignConfig({
        channels: Array.from(new Set(values.adAccounts?.map(adAccount => adAccount?.dspCode).filter(Boolean) ?? [])),
        requestedFields: ['bid_strategy', 'budget_pacing'],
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

  const hasValidationErrors = useMemo(() => {
    return validationErrors && validationErrors.length > 0;
  }, [validationErrors]);

  const budgetBaseInput = {
    iconProps: {
      start: [{ icon: <Typography>$</Typography> }],
      end: [{ icon: <Typography variant="body-regular">USD</Typography> }],
    },
    onKeyDown: (evt: KeyboardEvent<HTMLInputElement>) => {
      if (evt.key === 'e' || evt.key === 'E') {
        evt.preventDefault();
      }
    },
    onInput: (e: any) => {
      const value = e.target.value;
      const decimalPart = value.split('.')[1];
      if (decimalPart && decimalPart.length > 2) {
        e.target.value = parseFloat(value).toFixed(2);
      }
    },
  };

  return (
    <div>
      <div className={styles.container}>
        <div className={styles.sub_container}>
          <FormHeaderSnippet icon={<Landmark />} title="Budget & Bidding" subTitle="Set Budget for Ad Item" />
          <div className={styles.placement_wrapper}>
            <InfoSupportTip
              tip={
                <>
                  <Typography variant="caption-semibold">
                    Choose how you'd like to bid for this ad item - CPM (per 1,000 impressions), CPC (per click), or CPA
                    (per acquisition)
                  </Typography>
                  <br />
                  <Typography variant="caption-regular" color={carterColors['text-900']}>
                    Our media plan automatically adjusts the bidding strategy based on your campaign objective to ensure
                    optimal ad delivery as per each Channel/DSP. You can still choose your preferred method here, the
                    system will use it as a starting point and fine-tune in real-time for better performance.
                  </Typography>
                </>
              }
            />
            <div className={styles.fields_wrapper}>
              <Field
                label="Set Bid Strategy"
                className={styles.field_item}
                required
                errorMessage={touched.bidStrategy && errors.bidStrategy}
              >
                <CarterRadioGroup
                  options={getUnifiedFieldsAndValues(data, 'bid_strategy')}
                  radioFirst
                  value={values.bidStrategy}
                  disabled={isViewMode}
                  className={styles.radio_wrapper}
                  onValueChange={newValue => {
                    setValues(prev => ({
                      ...prev,
                      bidStrategy: newValue,
                    }));
                  }}
                />
              </Field>
            </div>
            <div className={styles.fields_wrapper}>
              <Field
                label="Set Lifetime Budget"
                fullWidth
                required
                errorMessage={errors.lifetimeBudget}
                moreInfo="Set a limit on how much your Ad can spend during its lifetime.
                 Make sure to add the entire amount that your channels will consume combined."
              >
                <CarterInput
                  id="lifetimeBudget"
                  name="lifetimeBudget"
                  value={values.lifetimeBudget}
                  onChange={handleChange}
                  type="number"
                  hideSpinButtons
                  onBlur={handleBlur}
                  placeholder="Enter Lifetime Budget Cap"
                  {...budgetBaseInput}
                />
              </Field>

              <Field
                label="Daily Budget Cap"
                fullWidth
                errorMessage={touched.dailyBudget && errors.dailyBudget}
                moreInfo="Set a limit for how much your Ad can spend per day. The limit will allow us to manage daily spend for each channel."
              >
                <CarterInput
                  id="dailyBudget"
                  name="dailyBudget"
                  value={values.dailyBudget}
                  type="number"
                  hideSpinButtons
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Enter Daily Budget Cap"
                  {...budgetBaseInput}
                />
              </Field>
            </div>
            <div className={styles.fields_wrapper}>
              <Field
                label="Pacing Strategy"
                className={styles.field_item}
                required
                errorMessage={touched.budgetPacing && errors.budgetPacing}
                moreInfo="Controls how your budget is distributed across the campaign duration."
              >
                <CarterRadioGroup
                  options={getUnifiedFieldsAndValues(data, 'budget_pacing')}
                  radioFirst
                  value={values.budgetPacing}
                  disabled={isViewMode}
                  className={styles.radio_wrapper}
                  onValueChange={newValue => {
                    setValues(prev => ({
                      ...prev,
                      budgetPacing: newValue,
                    }));
                  }}
                />
              </Field>
            </div>
            <div>
              <div className={styles.fields_wrapper_goal}>
                <Field
                  label="Goal CPM Bid"
                  required
                  fullWidth
                  errorMessage={touched.goalBid && errors.goalBid}
                  moreInfo={
                    isPreferredDeal
                      ? 'For Preferred Deals, Goal Bid is automatically set to the Fixed Price specified in Deal Details.'
                      : 'Your target bid per impression, click, or acquisition (depending on strategy). ' +
                        'The system uses this as a guide to optimize actual bids dynamically.'
                  }
                >
                  <CarterInput
                    id="goalBid"
                    name="goalBid"
                    {...getBaseNumberInputProps()}
                    value={values.goalBid}
                    onChange={handleChange}
                    hideSpinButtons
                    onBlur={handleBlur}
                    placeholder="Enter Goal Bid"
                    disabled={isViewMode || isPreferredDeal}
                    {...budgetBaseInput}
                  />
                </Field>
                {/* <Field
                  label="Enter Max Bid"
                  fullWidth
                  errorMessage={touched.maxBid && errors.maxBid}
                  moreInfo={
                    isPreferredDeal
                      ? 'Max Bid is not applicable for Preferred Deals as the bid is fixed at the agreed price.'
                      : 'Maximum bid amount allowed for this ad item.'
                  }
                >
                  <CarterInput
                    {...getBaseNumberInputProps()}
                    id="maxBid"
                    name="maxBid"
                    value={values.maxBid}
                    hideSpinButtons
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder={isPreferredDeal ? 'N/A for Preferred Deals' : 'Enter Max Bid'}
                    disabled={isViewMode || isPreferredDeal}
                    {...budgetBaseInput}
                  />
                </Field> */}
              </div>
            </div>
            <div className={styles.bid_note}>
              <Typography color={carterColors['text-500']} variant="caption-medium">
                Note: The bid value you enter will serve as a reference point for our system to optimize and determine
                the final bid value to be submitted to the Channel.
              </Typography>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.navigate_to_next}>
        <Button
          icon={<ChevronRight color={hasValidationErrors ? carterColors['grey-600'] : carterColors['brand-600']} />}
          variant="tertiary"
          label="Save & Proceed"
          disabled={hasValidationErrors}
          onClick={handleSaveAndProceed}
        >
          Save & Proceed
        </Button>
      </div>
    </div>
  );
};

export default BudgetForm;
