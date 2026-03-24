import { useFormikContext } from 'formik';
import {
  Button,
  CarterCheckbox,
  CarterInput,
  CarterMultiSelect,
  CarterRadioGroup,
  CarterSelect,
  Typography,
  carterColors,
} from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { useMemo, useRef, useState } from 'react';
import { BookUser, ChevronRight } from 'lucide-react';
import { StatusType } from 'types';
import DateTimeParser from '@/lib/date-time-parser';
import Field from '@/components/field/field.component';
import useAccount from '@/contexts/account/account-data.hook';
import { getBaseNumberInputProps } from '@/layouts/social-form-layout/helper';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { BOOLEAN_OPTIONS } from '@/common/picker-options';
import { BOOLEAN_ENUM } from '@/common/constants';
import { useUserListForDropdown } from '@/contexts/user-data/user-list.hook';
import { UserDropDownItem } from '@/types/users';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import styles from '../styles/social-campaign-form.module.scss';
import { useSocialCampaignFormStatus } from '../context/campaign-status.provider';
import { UnifiedCampaignFormInput } from '../helper/campaign-form.type';
import CampaignObjectivePicker from '../../common/campaign-objective-picker/campaign-objective-picker.component';
import InfoSupportTip from '../../common/info-support-tip/info-support-tip.component';
import { useUnifiedAdvertiserForDropdown } from '../helper/use-unified-advertiser.hook';
import { useCampaignDetails } from '../../contexts/campaign-details.provider';

const FIFTEEN_SECONDS = 1000 * 15;

const OffsiteCampaignForm: React.FC = () => {
  const { isLoading, unifiedAdvertiserList, handleScroll, handleSearch, totalCount } = useUnifiedAdvertiserForDropdown({
    filters: {
      status: StatusType.Active,
    },
  });
  const {
    isLoading: isUserLoading,
    userList,
    handleScroll: handleUserScroll,
    handleSearch: handleUserSearch,
    handleFilterChange: handleUserFilterChange,
  } = useUserListForDropdown();
  const { query } = useRouter();
  const isEditCampaign = !!query?.campaignId;
  const { isEditMode, isViewMode } = useSocialCampaignFormStatus();
  const { touched, errors, values, dirty, isValid, setFieldValue, handleChange, setValues, submitForm } =
    useFormikContext<UnifiedCampaignFormInput>();
  const { account, timeZone } = useAccount();
  const [isImmediatelyChecked, setIsImmediatelyChecked] = useState<boolean>(false);
  const startDateTimer = useRef<NodeJS.Timeout>();

  const { campaign } = useCampaignDetails();

  const isCurrentTimePassed = DateTimeParser.utc(values.startDate).isBefore(DateTimeParser.utc());
  const isEndTimePassed = DateTimeParser.utc(values.endDate).isBefore(DateTimeParser.utc());

  const showImmediatelyOption = () => {
    if (campaign?.status === StatusType?.Draft) return true;
    if (!campaign?.startDate) return true;
    if (isImmediatelyChecked) return true;
    if (!isCurrentTimePassed) return true;
    return false;
  };

  const handleImmediatelyCheckChange = (checked: boolean) => {
    const currentTime = DateTimeParser.tz(timeZone).utc();
    if (checked) {
      currentTime.add(1, 'minute');
      startDateTimer.current = setInterval(() => {
        setFieldValue?.('startDate', DateTimeParser.tz(timeZone).utc().add(1, 'minute'));
      }, FIFTEEN_SECONDS);
    } else {
      currentTime.add(1, 'hour').set('minute', 0).set('seconds', 0).set('milliseconds', 0);
      clearInterval(startDateTimer.current);
    }
    setFieldValue?.('startDate', currentTime);
    setIsImmediatelyChecked(checked);
  };

  const getDatePickerDisabledState = () => {
    if (campaign?.status === StatusType?.Draft) return false;
    if (isCurrentTimePassed && isEndTimePassed) return true;
    else if (campaign?.startDate === undefined) return false;
    else if (isImmediatelyChecked || (isCurrentTimePassed && isImmediatelyChecked) || isCurrentTimePassed)
      return 'start';
    else return false;
  };

  const minEndDateTime = useMemo(() => {
    const now = DateTimeParser.tz(timeZone);
    const parsedStartDate =
      typeof values.startDate === 'string'
        ? DateTimeParser.tz(values.startDate, timeZone)
        : values.startDate?.clone?.() || now;
    if (isEditMode) {
      return parsedStartDate.isBefore(now) ? now.clone().add(1, 'hour') : parsedStartDate.clone().add(1, 'hour');
    }
    return parsedStartDate.clone().add(1, 'hour');
  }, [isEditMode, values.startDate, timeZone]);

  return (
    <div className={styles.sub_container}>
      <FormHeaderSnippet
        icon={<BookUser />}
        title="Campaign Name"
        subTitle="Assign a unique name to this campaign for your eyes only"
      />
      <div className={styles.placement_wrapper}>
        <InfoSupportTip
          tip="Start by giving your campaign a name, selecting its objective, and assigning ownership.
        This helps organize and track campaigns effectively"
        />
        <div className={styles.fields_wrapper}>
          <Field label="Campaign Name" fullWidth required errorMessage={touched.name && errors.name}>
            <CarterInput
              id="name"
              value={values.name}
              onChange={handleChange}
              placeholder="Enter a name for your Campaign"
            />
          </Field>
          <Field label="Select Advertiser" fullWidth required errorMessage={errors.brandId}>
            <CarterSelect
              value={values.brandId}
              isLoading={isLoading}
              options={unifiedAdvertiserList}
              width="100%"
              onLoadMore={handleScroll}
              disabled={isEditCampaign}
              onSearch={(text: string) => {
                setFieldValue('brandId', '');
                handleSearch(text);
              }}
              onChange={({ target }) => {
                setFieldValue('brandId', target.value);
                if (target.value) {
                  handleUserFilterChange({ advertiserId: target.value });
                }
              }}
              hasMore={totalCount > unifiedAdvertiserList?.length}
              placeholder="Select Advertiser from the list"
              fallbackLabel={values.brandName}
              trimLabelLength={90}
            />
          </Field>
        </div>
        <div className={styles.fields_wrapper}>
          <Field
            label="Campaign Objective"
            fullWidth
            required
            errorMessage={touched.objective && errors.objective}
            moreInfo="Your campaign objective is the business goal you hope to achieve by running your ads."
          >
            <CampaignObjectivePicker
              selected={values.objective}
              disabled={isEditMode || isViewMode}
              handleObjectiveSelect={objective => {
                setValues({ ...values, objective });
              }}
            />
          </Field>
        </div>
        <div className={styles.fields_wrapper}>
          <Field label="Owner Name" required fullWidth>
            <CarterInput value={values.ownerName} disabled />
          </Field>
          <Field label="User Type" required fullWidth>
            <CarterInput value={values.userType?.toUpperCase()} disabled />
          </Field>
        </div>
        <div className={styles.fields_wrapper}>
          <Field label="Media plan ID" fullWidth>
            <CarterInput value={values.mediaPlanId} id="mediaPlanId" onChange={handleChange} />
          </Field>
          <Field
            label="Campaign Managers"
            fullWidth
            moreInfo="Add teammates who can edit, approve, and manage the campaign."
          >
            <CarterMultiSelect
              options={userList}
              value={values.managers}
              disabled={!values.brandId}
              loading={isUserLoading}
              hideInput={isViewMode}
              handleSearch={handleUserSearch}
              handleScroll={handleUserScroll}
              filterOptions={option => option}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              renderItem={(item: UserDropDownItem) => <Typography trimLength={30}>{item.label}</Typography>}
              onChange={(_e, selected) => setFieldValue('managers', selected)}
            />
          </Field>
        </div>

        <div className={styles.fields_wrapper}>
          <Field
            label="Start and End Date"
            fullWidth
            moreInfo={`The dates you select will be in ${timeZone} timezone. Make sure this timezone aligns with your intended schedule`}
            errorMessage={errors.startDate || errors.endDate}
            RightComponent={() =>
              showImmediatelyOption() ? (
                <div className={styles.immediate_wrapper}>
                  <CarterCheckbox
                    checked={!!isImmediatelyChecked}
                    onChange={({ target }) => {
                      handleImmediatelyCheckChange(target.checked);
                    }}
                    label="Start Immediately"
                  />
                </div>
              ) : null
            }
          >
            <DateRangePicker
              value={{ startDate: values.startDate, endDate: values.endDate }}
              disabled={getDatePickerDisabledState()}
              withTimezone
              unified={!isEditCampaign || !values.startDate || !values.endDate}
              calendarProps={{
                startDatePicker: {
                  minDateTime: DateTimeParser.tz(timeZone).add(1, 'hour'),
                  maxDateTime: isImmediatelyChecked ? DateTimeParser.tz(timeZone).add(5, 'minutes') : undefined,
                },
                endDatePicker: {
                  minDateTime: minEndDateTime,
                },
              }}
              onChange={({ startDate, endDate }: any) => {
                if (isImmediatelyChecked && startDate) {
                  const now = DateTimeParser.tz(timeZone);
                  const selectedStartDate = DateTimeParser.tz(startDate, timeZone);

                  if (selectedStartDate.isAfter(now.clone().add(5, 'minutes'))) {
                    return;
                  }
                }

                setValues(prev => ({
                  ...prev,
                  startDate,
                  endDate,
                }));
              }}
              showClearButton
              unifiedImmediatelyChecked={isImmediatelyChecked}
            />
          </Field>
          <Field
            label="Total Budget (Cap Limit)"
            errorMessage={touched.totalBudget && errors.totalBudget}
            fullWidth
            moreInfo={
              "The maximum spend for this campaign across all ad items. We won't exceed this cap. " +
              '(Recommended to leave empty and use Ad Item Lifetime Budget)'
            }
          >
            <CarterInput
              name="totalBudget"
              value={values.totalBudget}
              onChange={handleChange}
              disabled={isViewMode}
              data-testid="budget-Amount"
              {...getBaseNumberInputProps(account)}
              onKeyDown={evt => (evt.key === 'e' || evt.key === 'E') && evt.preventDefault()} // prevent e/E from being pressed
              onPaste={evt => {
                const paste = evt.clipboardData?.getData('text');
                if (paste && (/[eE-]/.test(paste) || parseFloat(paste) <= 0)) {
                  evt.preventDefault();
                }
              }}
              min="0"
              step=".01"
            />
          </Field>
        </div>
        <div className={styles.fields_wrapper}>
          <Field
            label="Optimize among Ad Items"
            fullWidth
            required
            moreInfo="Let the system auto-allocate budget toward better-performing ad items within this campaign."
          >
            <CarterRadioGroup
              options={BOOLEAN_OPTIONS}
              radioFirst
              value={values.isOptimize ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
              disabled={isViewMode}
              className={styles.radio_wrapper}
              onValueChange={newValue => {
                setValues(prev => ({
                  ...prev,
                  isOptimize: newValue === BOOLEAN_ENUM.YES,
                }));
              }}
            />
          </Field>
          <Field label="Timezone" required fullWidth>
            <CarterInput name="timezone" value={values.timezone} onChange={handleChange} disabled />
          </Field>
        </div>
        <div className={styles.fields_wrapper}>
          <Field label="Currency" fullWidth required>
            <CarterSelect
              options={[
                { label: 'USD', value: 'USD' },
                { label: 'INR', value: 'INR' },
              ]}
              name="currency"
              disabled
              width="49%"
              value={values.currency}
              onChange={handleChange}
            />
          </Field>
        </div>
      </div>
      <div className={styles.navigate_to_next}>
        <Button
          icon={<ChevronRight color={!dirty || !isValid ? carterColors['grey-600'] : carterColors['brand-600']} />}
          variant="tertiary"
          label={isEditCampaign ? 'Save & Exit' : 'Save & Proceed'}
          disabled={!dirty || !isValid}
          onClick={submitForm}
        />
      </div>
    </div>
  );
};

export default OffsiteCampaignForm;
