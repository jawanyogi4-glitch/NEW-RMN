import { useFormikContext } from 'formik';
import { CarterCheckbox, CarterInput, CarterSelect, Typography } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import { ChannelCode, EnumDealType, UniversalFieldConfig } from 'types';
import Field from '@/components/field/field.component';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import useAccount from '@/contexts/account/account-data.hook';
import { UnifiedAdItemFormInput } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import { BookCheck } from '@/lib/icons';
import DateTimeParser from '@/lib/date-time-parser';
import { useCampaignDetails } from '@/modules/social-campaign-forms/contexts/campaign-details.provider';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import { useAdItemFormStatus } from '@/modules/social-campaign-forms/ad-item/context/ad-item-status.provider';
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import { OffsiteDealTypeOptions, UNIFIED_AD_ITEM_LABELS } from '@/common/constants';
import styles from './unified-ad-item-details.module.scss';
import UnifiedAdItemDealTypeForm from './unified-ad-item-deal-type-form/unified-ad-item-deal-type-form.component';

interface IUnifiedAdItemDetailsForm {
  configData?: Array<UniversalFieldConfig>;
}

const UnifiedAdItemDetailsForm: React.FC<IUnifiedAdItemDetailsForm> = props => {
  const { configData } = props;
  const { timeZone } = useAccount();

  const { campaign } = useCampaignDetails();
  const { isViewMode } = useAdItemFormStatus();

  const {
    touched,
    errors,
    values,
    handleChange,
    setFieldValue,
    setValues,
    handleBlur,
    setFieldTouched,
    validateField,
  } = useFormikContext<UnifiedAdItemFormInput>();

  const isStartImmediatelyDisabled = useMemo(() => {
    if (!campaign?.startDate) return false;
    return DateTimeParser().isBefore(DateTimeParser(campaign.startDate));
  }, [campaign?.startDate]);

  const minEndDateTime = useMemo(() => {
    const now = DateTimeParser.tz(timeZone);

    if (values?.startDate) {
      return DateTimeParser.tz(values.startDate as any, timeZone);
    }

    if (campaign?.startDate) {
      return DateTimeParser.tz(campaign.startDate, timeZone);
    }

    return now.clone().add(1, 'hour');
  }, [values?.startDate, campaign?.startDate, timeZone]);

  const handleDealTypeChange = (newDealType: string) => {
    const isPMPOrPreferred = newDealType === EnumDealType.Pmp || newDealType === EnumDealType.Pd;

    setValues(prev => {
      let updatedAdAccounts = prev.adAccounts;

      if (isPMPOrPreferred) {
        updatedAdAccounts = prev.adAccounts?.filter(
          acc =>
            ![ChannelCode?.MetaFacebook, ChannelCode?.MetaInstagram, ChannelCode.Snapchat].includes(
              acc.dspCode?.toUpperCase() as ChannelCode,
            ),
        );

        if (updatedAdAccounts && updatedAdAccounts.length > 1) {
          updatedAdAccounts = [updatedAdAccounts[0]];
        }
      }

      // Reset ad types whenever deal type changes so the UI reflects the new context
      // and the user re-selects from the options valid for the new deal type / channels
      return {
        ...prev,
        dealType: newDealType,
        adAccounts: updatedAdAccounts,
        adTypes: [],
        inventory: {
          ...(prev.inventory ?? {}),
          placements: [],
        },
        dealDetail: {
          dealIds: [],
          price: undefined,
          exchange: [],
        },
      };
    });
  };

  return (
    <FormCardLayout
      headerProps={{
        title: 'Ad Item Details',
        subTitle: 'Basic identification and scheduling for this ad item',
        icon: <BookCheck />,
      }}
    >
      <div className={styles.container}>
        <div className={styles.row_wrapper}>
          <Field label="Ad item Name" fullWidth required errorMessage={touched.name && errors.name}>
            <CarterInput
              id="name"
              name="name"
              onBlur={handleBlur}
              value={values.name}
              onChange={handleChange}
              placeholder="Enter a name for your Ad item"
            />
          </Field>
          <Field
            label="Start and End Date"
            required
            fullWidth
            moreInfo={`The dates you select will be in ${timeZone?.replace(/_/g, ' ')} timezone. Make sure this timezone aligns with your intended schedule`}
            errorMessage={errors.startDate || errors.endDate}
            RightComponent={() => (
              <div className={styles.immediate_wrapper}>
                <CarterCheckbox
                  checked={values.startImmediately}
                  disabled={isStartImmediatelyDisabled}
                  onChange={({ target }) => {
                    const isChecked = target.checked;
                    setFieldValue('startImmediately', isChecked);

                    // When checking "Start Immediately", update startDate to next closest hour
                    if (isChecked) {
                      const now = DateTimeParser.tz(timeZone);
                      const nextHour = now.clone().startOf('hour').add(1, 'hour');
                      setFieldValue('startDate', nextHour);
                    }
                  }}
                  label="Start Immediately"
                />
              </div>
            )}
          >
            <DateRangePicker
              value={{ startDate: values.startDate, endDate: values.endDate }}
              disabled={isViewMode || (values.startImmediately ? 'start' : undefined)}
              withTimezone
              calendarProps={{
                startDatePicker: {
                  minDateTime: campaign?.startDate
                    ? DateTimeParser(campaign?.startDate)
                    : DateTimeParser.tz(timeZone).add(1, 'hour'),
                  maxDateTime: values.startImmediately
                    ? DateTimeParser.tz(timeZone).add(5, 'minutes')
                    : DateTimeParser(campaign?.endDate),
                },
                endDatePicker: {
                  minDateTime: minEndDateTime,
                  maxDateTime: DateTimeParser(campaign?.endDate),
                },
              }}
              onChange={({ startDate, endDate }: any) =>
                setValues(prev => ({
                  ...prev,
                  startDate,
                  endDate,
                }))
              }
            />
          </Field>
        </div>

        <div className={styles.row_wrapper}>
          <Field
            label="Deal Type"
            fullWidth
            footerNote="Open Auction runs across all selected channels. PMP or Preferred Deal applies to a single channel only."
            errorMessage={touched?.dealType && errors?.dealType}
            required
          >
            <CarterSelect
              value={values?.dealType || ''}
              options={OffsiteDealTypeOptions.map(option => {
                const availableDealTypes = getUnifiedFieldsAndValues(configData, 'deal_type');
                const isDisabled =
                  availableDealTypes.length > 0 && !availableDealTypes.some(dt => dt.value === option.value);
                return {
                  ...option,
                  disabled: isViewMode || isDisabled,
                };
              })}
              clearable={false}
              readOnly
              onChange={({ target }) => {
                handleDealTypeChange(target.value);
              }}
              placeholder="Select Deal Type"
              trimLabelLength={90}
            />
          </Field>

          <Field
            label={UNIFIED_AD_ITEM_LABELS?.freqCap}
            fullWidth
            errorMessage={touched.frequencyCap && errors.frequencyCap}
            footerNote="Limits how often a single user sees this ad per day"
            moreInfo="The frequency cap allows you to specify the maximum number of times a user is exposed to an ad per day."
          >
            <div className={styles.freq_cap_wrapper}>
              <CarterInput
                disabled={isViewMode}
                name="frequencyCap"
                id="frequencyCap"
                type="number"
                hideSpinButtons
                width="100%"
                value={values.frequencyCap}
                onChange={e => {
                  // Mark field as touched so validation shows immediately
                  setFieldTouched('frequencyCap', true, false);
                  handleChange(e);
                  // Always set frequency cap duration to 1 day
                  setFieldValue('frequencyCapDurationDays', 1, false);
                  // Trigger validation after state updates
                  setTimeout(() => validateField('frequencyCap'), 0);
                }}
                onBlur={handleBlur}
                onKeyDown={evt => (evt.key === 'e' || evt.key === 'E') && evt.preventDefault()}
              />
              <Typography>Max Impressions Per</Typography>
              <CarterInput className={styles.max_impressions_per_day_input} disabled value="Day" />
            </div>
          </Field>
        </div>

        <UnifiedAdItemDealTypeForm />
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAdItemDetailsForm;
