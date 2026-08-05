import {
  CarterMultiSelect,
  CarterInput,
  CarterRadioGroup,
  CarterSelect,
  Typography,
  CarterCheckbox,
  Tooltip,
  Button,
  carterColors,
} from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { AdItemType, GoalType, PacingWeight } from 'types';
import { useEffect, useRef, useState, useMemo } from 'react';
import Field from '@/components/field/field.component';
import useAccount from '@/contexts/account/account-data.hook';
import { AD_PACING_OPTIONS, AD_PRIORITY_OPTIONS, BOOLEAN_OPTIONS } from '@/common/picker-options';
import { BOOLEAN_ENUM, REQUIRED_AD_ITEM_LABELS } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import DateTimeParser from '@/lib/date-time-parser';
import usePlatform from '@/contexts/platform/platform.hook';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import AdTypePicker from '@/modules/campaign-forms/common/ad-type-picker/ad-type-picker.component';
import { AppWindow, BookUser, Tent } from '@/lib/icons';
import styles from '../../styles/sections/configuration-form.module.scss';
import {
  getCreativeSizeForAdItem,
  useCreativeSizeForAdItem,
  usePageTypesForAdItem,
  PreventNegative,
} from '../../helper/ad-item-form-list.helper';
import { useAdItemFormStatus } from '../../context/ad-item-status.provider';
import { useAutoFillTargeting } from '../../context/autofill-targeting.provider';
import { AdItemFormInput, AdItemFormSectionNextEvent } from '../../helper/ad-item-form-types';
import AdUnitPlacementField from './common/ad-unit-placement-field.component';
import FormHeaderSnippet from './common/form-header-snippet.component';

const FIFTEEN_SECONDS = 1000 * 15;

interface ConfigurationFormProps {
  onNext: AdItemFormSectionNextEvent;
}

const ConfigurationForm: React.FC<ConfigurationFormProps> = ({ onNext }) => {
  const { isAdvertiser } = useUser();
  const { timeZone } = useAccount();
  const { values, touched, errors, setValues, handleChange, setFieldValue, submitCount } =
    useFormikContext<AdItemFormInput>();
  const { isActiveOrDraft, isEditMode, isViewMode, isActive } = useAdItemFormStatus();
  const { resetTargetingState } = useAutoFillTargeting();
  const startDateTimer = useRef<NodeJS.Timeout>();

  const [isImmediatelyChecked, setIsImmediatelyChecked] = useState<boolean>(false);

  const platformList = usePlatform({ silent: true });

  const { pageTypes, isLoading } = usePageTypesForAdItem({
    filters: {
      platformIds: values.platformIds?.map(item => item.value),
      ...(isAdvertiser && Boolean(values.advertiserId) && { advertiserIds: [values.advertiserId as string] }),
      ...(isAdvertiser && {
        advertiserEligible: true,
      }),
    },
  });

  const { creativeSizeList, isLoading: isLoadingCreativeSize } = useCreativeSizeForAdItem({
    ...(values.type && { slotType: values.type as any }),
    pageType: values.pageType,
    platformIds: values.platformIds?.map(item => item.value),
  });

  const handleImmediatelyCheckChange = (checked: boolean) => {
    const currentTime = DateTimeParser.tz(timeZone).utc();
    if (checked) {
      startDateTimer.current = setInterval(() => {
        setFieldValue?.('startDate', DateTimeParser.tz(timeZone).utc(), false);
      }, FIFTEEN_SECONDS);
    } else {
      currentTime.add(1, 'hour').set('minute', 0).set('seconds', 0).set('milliseconds', 0);
      clearInterval(startDateTimer.current);
    }
    setFieldValue?.('startDate', currentTime);
    setIsImmediatelyChecked(checked);
  };

  useEffect(() => {
    return () => {
      if (startDateTimer.current) {
        clearInterval(startDateTimer.current);
      }
    };
  }, []);

  const handleDependentFieldUpdate = (key: 'pageType' | 'platformIds' | 'type', value: any) => {
    if (key === 'type') {
      setValues(prev => ({
        ...prev,
        [key]: value,
        pageType: [],
        adSlotIds: [],
        placementIds: [],
        adSize: getCreativeSizeForAdItem(value),
      }));
      resetTargetingState();
    }
    if (key === 'platformIds') {
      setValues(prev => ({
        ...prev,
        [key]: value,
        pageType: [],
        adSlotIds: [],
        placementIds: [],
        adSize: getCreativeSizeForAdItem(prev.type as AdItemType),
      }));
    }
    if (key === 'pageType') {
      setValues(prev => ({
        ...prev,
        [key]: value,
        adSlotIds: [],
        placementIds: [],
        adSize: getCreativeSizeForAdItem(prev.type as AdItemType),
      }));
    }
  };

  const ShowImmediatelyOption = !isActive && !isViewMode;

  const isCreativeSizeDisabled =
    !values.type || !values.pageType?.length || !values.platformIds?.length || values.type !== AdItemType.Display;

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

  const requiredFieldErrors = useMemo(() => {
    const errorKeys = Object.keys(errors).filter(key => key in REQUIRED_AD_ITEM_LABELS);

    if (values.isFreqCapEnabled && errors.freqCapPerUser) {
      if (!errorKeys.includes('freqCapPerUser')) {
        errorKeys.push('freqCapPerUser');
      }
    } else if (!values.isFreqCapEnabled && errorKeys.includes('freqCapPerUser')) {
      const index = errorKeys.indexOf('freqCapPerUser');
      if (index > -1) {
        errorKeys.splice(index, 1);
      }
    }

    return errorKeys;
  }, [errors, values.isFreqCapEnabled]);
  return (
    <div className={styles.container}>
      <div className={styles.sub_container}>
        {submitCount > 0 && requiredFieldErrors.length > 0 && (
          <div className={styles.error_banner}>
            <Typography fontSize="sm" color={carterColors['red-700']}>
              {`${requiredFieldErrors.length} missing required field${requiredFieldErrors.length > 1 ? 's' : ''}: `}
              {requiredFieldErrors.map((field, index) => (
                <strong key={field}>
                  {REQUIRED_AD_ITEM_LABELS[field as keyof typeof REQUIRED_AD_ITEM_LABELS] || field}
                  {index < requiredFieldErrors.length - 1 ? ', ' : ''}
                </strong>
              ))}
            </Typography>
          </div>
        )}
        <FormHeaderSnippet
          icon={<BookUser />}
          title="Ad Item Details"
          subTitle="Set precise displaying details for your ad item. *"
        />
        <div className={styles.details_wrapper}>
          <Field label="Ad Item Name" required fullWidth errorMessage={touched.name && errors.name}>
            <CarterInput
              id="name"
              disabled={isViewMode}
              value={values.name}
              onChange={handleChange}
              data-testid="aditem-name-input"
            />
          </Field>
          <Field
            label="Start and End Date"
            required
            fullWidth
            moreInfo={`The dates you select will be in ${timeZone?.replace(/_/g, ' ')} timezone. Make sure this timezone aligns with your intended schedule`}
            errorMessage={errors.startDate || errors.endDate}
            RightComponent={() =>
              ShowImmediatelyOption ? (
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
              disabled={isViewMode || (isActive || isImmediatelyChecked ? 'start' : undefined)}
              withTimezone
              calendarProps={{
                startDatePicker: {
                  minDateTime: DateTimeParser.tz(timeZone).add(1, 'hour'),
                },
                endDatePicker: {
                  minDateTime: minEndDateTime,
                },
              }}
              onChange={({ startDate, endDate }: any) => {
                setValues(prev => ({
                  ...prev,
                  startDate,
                  endDate,
                }));
              }}
            />
          </Field>
        </div>
      </div>
      <div className={styles.sub_container}>
        <FormHeaderSnippet
          icon={<AppWindow />}
          title="Ad Format"
          subTitle="Select a style and presentation for the Ad Item *"
        />
        <div className={styles.type_wrapper}>
          <AdTypePicker
            withMargin={false}
            selected={values.type}
            disabled={isEditMode || isViewMode}
            handleAdSelect={item => handleDependentFieldUpdate('type', item)}
          />
        </div>
      </div>
      <div className={styles.sub_container}>
        <FormHeaderSnippet
          icon={<Tent />}
          title="Ad Item Placement"
          subTitle="Standards for displaying the ad item. *"
        />
        <div className={styles.placement_wrapper}>
          <div className={styles.fields_wrapper}>
            <Field
              label="Platform"
              required
              className={styles.field_item}
              errorMessage={touched.platformIds && errors.platformIds}
              moreInfo="Choose the platform where the ad item will be displayed on"
            >
              <CarterMultiSelect
                options={platformList}
                hideInput={isViewMode}
                placeholder="Select Platform"
                disabled={!isActiveOrDraft || isViewMode}
                isOptionEqualToValue={(opt, val) => opt.value === val.value}
                value={values.platformIds}
                onChange={(_e, selected) => handleDependentFieldUpdate('platformIds', selected)}
                renderItem={item => <Typography>{item.label}</Typography>}
                data-testid="aditem-platform-dropdown"
              />
            </Field>
            <Field
              label="Page Type"
              required
              className={styles.field_item}
              errorMessage={touched.pageType && errors.pageType}
              moreInfo="Choose the type of the page where the ad item will be displayed on"
            >
              <CarterMultiSelect
                options={pageTypes}
                value={values.pageType}
                hideInput={isViewMode}
                loading={isLoading}
                placeholder="Select Page Type"
                isOptionEqualToValue={(opt, val) => opt === val}
                disabled={!isActiveOrDraft || !values.platformIds?.length || isViewMode}
                onChange={(_e, selected) => handleDependentFieldUpdate('pageType', selected)}
                renderItem={item => <Typography>{item}</Typography>}
                data-testid="aditem-pagetype-dropdown"
              />
            </Field>
          </div>
          <div className={styles.fields_wrapper}>
            <Field
              label="Creative Size"
              required
              className={styles.field_item}
              errorMessage={touched.adSize && errors.adSize}
              moreInfo="Choose a suitable size for your creatives"
            >
              <CarterMultiSelect
                options={creativeSizeList}
                value={values.adSize}
                hideInput={isViewMode}
                loading={isLoadingCreativeSize}
                placeholder="Select Creative Size"
                isOptionEqualToValue={(opt, val) => opt.value === val.value}
                disabled={!isActiveOrDraft || isViewMode || isCreativeSizeDisabled}
                onChange={(_e, selected) => setFieldValue('adSize', selected)}
                renderItem={item => <Typography>{item.label}</Typography>}
                data-testid="aditem-creativesize-dropdown"
              />
            </Field>
            <Field
              label="Priority"
              required
              className={styles.field_item}
              errorMessage={touched.priority && errors.priority}
              moreInfo="Higher priority ad item will be served first"
            >
              <CarterSelect
                options={AD_PRIORITY_OPTIONS}
                name="priority"
                placeholder="Select Priority"
                width="100%"
                disabled={isAdvertiser || isViewMode}
                value={values.priority}
                onChange={({ target }) => setFieldValue('priority', target.value)}
                testId="aditem-priority-dropdown"
              />
            </Field>
          </div>
          <div className={styles.fields_wrapper}>
            <Field
              label="Ad Pacing"
              required
              className={styles.field_item}
              errorMessage={touched.pacingWeight && errors.pacingWeight}
              moreInfo="The speed of distributing the ad item to meet your predefined goal"
            >
              <Tooltip
                title={
                  values.goalType === GoalType.FlatRate
                    ? 'Pacing Type is automatically set to ASAP when Goal Type is Flat Rate'
                    : ''
                }
              >
                <div>
                  <CarterRadioGroup
                    value={values.pacingWeight}
                    disabled={isViewMode || values.goalType === GoalType.FlatRate}
                    radioFirst
                    className={styles.radio_wrapper}
                    onValueChange={newValue => {
                      setValues(prev => ({
                        ...prev,
                        pacingWeight: newValue,
                        ...(newValue === PacingWeight.Asap && {
                          dailyUpperLimitFlag: false,
                          dailyUpperLimitAmount: null,
                        }),
                      }));
                    }}
                    options={AD_PACING_OPTIONS}
                  />
                </div>
              </Tooltip>
            </Field>
            <Field label="Custom ID" className={styles.field_item} moreInfo="Enter Custom ID for Ad item">
              <CarterInput
                name="customId"
                disabled={isViewMode}
                placeholder="Custom ID for the ad item (optional)"
                data-testid="custom-id"
                value={values.customId ?? ''}
                onChange={handleChange}
              />
            </Field>
          </div>
          <div className={styles.fields_wrapper}>
            <Field
              label="Frequency Capping"
              required
              className={styles.field_item}
              moreInfo="Limit the number of times the ad is shown to the same person"
            >
              <CarterRadioGroup
                options={BOOLEAN_OPTIONS}
                radioFirst
                value={values.isFreqCapEnabled ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                disabled={isViewMode}
                className={styles.radio_wrapper}
                onValueChange={newValue => {
                  setValues(prev => ({
                    ...prev,
                    isFreqCapEnabled: newValue === BOOLEAN_ENUM.YES,
                    freqCapPerUser: 0,
                  }));
                }}
              />
            </Field>
            {values.isFreqCapEnabled && (
              <Field
                label="Frequency Per User (impression)"
                required
                className={styles.field_item}
                errorMessage={errors.freqCapPerUser}
              >
                <CarterInput
                  disabled={!values.isFreqCapEnabled || isViewMode}
                  name="freqCapPerUser"
                  value={values.freqCapPerUser ?? ''}
                  onChange={handleChange}
                  min={0}
                  onKeyDown={PreventNegative}
                  iconProps={{ end: [{ icon: <Typography>Per Day</Typography> }] }}
                  data-testid="aditem-frequency-input"
                />
              </Field>
            )}
          </div>
          <Field
            label={
              <>
                Is this a <strong>Conquest</strong> Ad Item?
              </>
            }
            required
            moreInfo="Conquest Ad Items involve buying all or most ad inventory on a specific platform or website during a set
                time, ensuring that only your ads are shown."
          >
            <CarterRadioGroup
              radioFirst
              options={BOOLEAN_OPTIONS}
              disabled={isAdvertiser || isViewMode}
              value={values.isConquest ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
              onValueChange={newValue => setFieldValue('isConquest', newValue === BOOLEAN_ENUM.YES)}
            />
          </Field>
          <Field
            label="Ad Unit/ Placement"
            required
            fullWidth
            moreInfo="The ad item will be displayed on selected Ad Unit/ Placement"
            errorMessage={touched.adSlotIds && errors.adSlotIds}
          >
            <AdUnitPlacementField />
          </Field>
        </div>
      </div>
      <div className={styles.button_wrapper}>
        <Button size="small" label="Next" onClick={() => onNext({ config: false, budget: true }, 'budget')} />
      </div>
    </div>
  );
};

export default ConfigurationForm;
