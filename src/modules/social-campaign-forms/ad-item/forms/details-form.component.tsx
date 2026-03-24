import { ChevronRight, Landmark } from 'lucide-react';
import {
  Button,
  CarterCheckbox,
  CarterChipInput,
  carterColors,
  CarterInput,
  CarterSelect,
  CarterSwitch,
  Typography,
} from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useMemo, useCallback, useEffect, useRef } from 'react';
import useSWR from 'swr';
import { ChannelCode, EnumDealType } from 'types';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import Field from '@/components/field/field.component';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser from '@/lib/date-time-parser';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import ChannelSelector from '@/modules/campaign-forms/common/channel-selector/channel-selector.component';
import {
  UNIFIED_AD_ITEM_LABELS,
  OpenChannelCode,
  OffsiteDealTypeOptions,
  channelDisplayNames,
} from '@/common/constants';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { BASE_PAGINATION } from '@/common/helpers';
import InfoSupportTip from '../../common/info-support-tip/info-support-tip.component';
import styles from '../styles/social-ad-item-form.module.scss';
import {
  getUnifiedFieldsAndValues,
  useAdTypePickerForSocialAd,
  useChannelPickerForSocialAd,
} from '../helper/social-ad-item-form.helper';
import UnifiedAdTypePicker from '../../common/unified-ad-type-picker/unified-ad-type-picker.component';
import { IFormSectionProps } from '../components/ad-item-form.component';
import { UnifiedAdItemFormInput } from '../helper/social-ad-item-form-types';
import { useAdItemFormStatus } from '../context/ad-item-status.provider';
import { useCampaignDetails } from '../../contexts/campaign-details.provider';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import PrivacyComplianceSection from '../components/privacy-compliance-section.component';

const DetailsForm: React.FC<IFormSectionProps> = ({ validationErrors, onValidate, onNavigateNext }) => {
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
  const { isViewMode } = useAdItemFormStatus();
  const { timeZone } = useAccount();
  const { campaign } = useCampaignDetails();
  const { adItem } = useAdItemDetails();

  const configService = useMemo(() => new UnifiedCampaignService(), []);

  const { data } = useSWR(
    {
      key: 'details-config-details',
      adAccounts: values.adAccounts,
    },
    payload => {
      const channels = Array.from(
        new Set(payload.adAccounts?.map(adAccount => adAccount?.dspCode).filter(Boolean) ?? []),
      );
      return configService.findOffsiteCampaignConfig({
        channels,
        requestedFields: ['deal_type', 'ad_type'],
      });
    },
  );

  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const { data: dspData } = useSWR(
    { key: 'dsp-channels' },
    () =>
      dspChannelsService.getDSPChannels({
        ...BASE_PAGINATION,
      }),
    { revalidateOnFocus: false },
  );

  const filteredOpenChannels = useMemo(() => {
    const activeCodes = dspData?.content?.filter(el => el?.isActive)?.map(el => el?.code) ?? [];

    return Object.values(OpenChannelCode).filter(channel => new Set(activeCodes).has(channel));
  }, [dspData]);

  const {
    adTypeOptions,
    supportedAdTypes,
    lockedAdTypes,
    isAllAdTypeToggleDisabled,
    isAllAdTypesChecked,
    getAdTypesForAllToggle,
    getValidAdTypesFromSelection,
    isChannelCompatibleWithLockedAdTypes,
  } = useAdTypePickerForSocialAd({
    data,
    adItem,
    values,
  });

  // Track previous supported ad types to detect actual changes
  const prevSupportedAdTypesRef = useRef<Set<string>>(new Set());

  // Auto-reset invalid ad types when channels change (supported ad types change)
  useEffect(() => {
    const prevTypes = prevSupportedAdTypesRef.current;

    // Case 1: No channels selected (supportedAdTypes is empty)
    // Reset to only locked ad types from edit mode
    if (supportedAdTypes.size === 0) {
      // Only update if previous had values (to avoid running on initial mount with no channels)
      if (prevTypes.size > 0 && values.adTypes && values.adTypes.length > 0) {
        // Keep only locked ad types, clear newly added ones
        const onlyLockedTypes = values.adTypes.filter(type => lockedAdTypes.includes(type));
        if (onlyLockedTypes.length !== values.adTypes.length) {
          setFieldValue('adTypes', onlyLockedTypes);
        }
      }
      prevSupportedAdTypesRef.current = new Set();
      return;
    }

    // Case 2: Channels are selected, filter invalid ad types
    const typesChanged =
      supportedAdTypes.size !== prevTypes.size || Array.from(supportedAdTypes).some(type => !prevTypes.has(type));

    prevSupportedAdTypesRef.current = new Set(supportedAdTypes);

    // Only filter ad types if supported types actually changed
    if (typesChanged && values.adTypes && values.adTypes.length > 0) {
      const validAdTypes = getValidAdTypesFromSelection(values.adTypes);
      if (validAdTypes.length !== values.adTypes.length) {
        setFieldValue('adTypes', validAdTypes);
      }
    }
  }, [supportedAdTypes, values.adTypes, getValidAdTypesFromSelection, setFieldValue, lockedAdTypes]);

  const {
    availableChannels,
    isAllChannelSelected: _isAllChannelSelected,
    getChannelsForAllToggle,
  } = useChannelPickerForSocialAd({
    values,
  });

  const isPMPDeal = useMemo(() => values.dealType === EnumDealType.Pmp, [values.dealType]);
  const isPreferredDeal = useMemo(() => values?.dealType === EnumDealType.Pd, [values.dealType]);
  const isDealTypeSelected = useMemo(() => isPMPDeal || isPreferredDeal, [isPMPDeal, isPreferredDeal]);

  // Ensure frequency cap duration is always set to 1 day (per day)
  useEffect(() => {
    if (values.frequencyCapDurationDays !== 1) {
      setFieldValue('frequencyCapDurationDays', 1);
    }
  }, [values.frequencyCapDurationDays, setFieldValue]);

  const filteredChannels = useMemo(() => {
    if (!isDealTypeSelected) return availableChannels;
    return availableChannels.filter(
      channel =>
        channel.channelCode &&
        ![ChannelCode.MetaFacebook, ChannelCode.MetaInstagram, ChannelCode.Snapchat].includes(
          channel.channelCode.toUpperCase() as ChannelCode,
        ),
    );
  }, [isDealTypeSelected, availableChannels]);

  // In edit mode, disable channels that don't support all locked ad types
  const disabledChannelCodes = useMemo(() => {
    if (lockedAdTypes.length === 0) return [];
    return filteredChannels
      .filter(channel => {
        const channelAdTypes = channel.adTypes
          ?.filter((type): type is string => type != null)
          .map(type => type.toUpperCase());
        return !isChannelCompatibleWithLockedAdTypes(channelAdTypes);
      })
      .map(channel => channel.channelCode)
      .filter((code): code is string => Boolean(code));
  }, [filteredChannels, lockedAdTypes, isChannelCompatibleWithLockedAdTypes]);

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

  const handleChannelToggle = (channelCode: string, seatId: string, enabled: boolean) => {
    if (enabled && lockedAdTypes.length > 0) {
      const channel = filteredChannels.find(ch => ch.channelCode === channelCode);
      const channelAdTypes = channel?.adTypes
        ?.filter((type): type is string => type != null)
        .map(type => type.toUpperCase());

      if (!isChannelCompatibleWithLockedAdTypes(channelAdTypes)) {
        return;
      }
    }

    setValues(prev => ({
      ...prev,
      adAccounts: isDealTypeSelected
        ? enabled
          ? [{ adAccount: seatId, dspCode: channelCode, seatId: seatId || null }]
          : []
        : enabled
        ? (prev.adAccounts ?? [])
            .filter(prevItem => prevItem.dspCode !== channelCode)
            .concat({ adAccount: seatId, dspCode: channelCode, seatId: seatId || null })
        : prev.adAccounts?.filter(prevItem => prevItem.dspCode !== channelCode),
    }));
  };

  const handleSeatIdChange = (channelCode: string, seatId: string) => {
    setValues(prev => ({
      ...prev,
      adAccounts: prev.adAccounts?.map(acc =>
        acc.dspCode === channelCode
          ? {
              adAccount: seatId,
              dspCode: channelCode,
              seatId,
            }
          : acc,
      ),
    }));
  };

  const handleSaveAndProceed = useCallback(async () => {
    if (onValidate) {
      const isValid = await onValidate();
      if (isValid) {
        onNavigateNext?.();
      }
    }
  }, [onValidate, onNavigateNext]);

  const handleDateRangeChange = useCallback(
    ({ startDate, endDate }: any) => {
      if (values.startImmediately && startDate) {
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
    },
    [setValues, values.startImmediately, timeZone],
  );

  const handleAllAdTypeChange = (checked: boolean) => {
    const updatedAdTypes = getAdTypesForAllToggle(checked);
    setFieldValue('adTypes', updatedAdTypes);
  };

  const _handleAllChannelsToggle = (checked: boolean) => {
    // For PMP/Preferred Deal: single selection only
    if (isDealTypeSelected) {
      if (checked && filteredChannels.length > 0) {
        const firstChannel = filteredChannels[0];
        const firstSeatId = firstChannel.seats?.[0]?.id || '';
        setValues(prev => ({
          ...prev,
          adAccounts: [
            {
              adAccount: firstSeatId,
              dspCode: firstChannel.channelCode || '',
              seatId: firstSeatId,
            },
          ],
          adTypes: [],
          // Reset inventory when changing ad accounts
          inventory: {
            ...(prev.inventory ?? {}),
            placements: [],
          },
        }));
      } else {
        setValues(prev => ({
          ...prev,
          adAccounts: [],
          adTypes: [],
          // Reset inventory when changing ad accounts
          inventory: {
            ...(prev.inventory ?? {}),
            placements: [],
          },
        }));
      }
    } else {
      const updatedAdAccounts = getChannelsForAllToggle(checked);
      const updatedAdTypes = getAdTypesForAllToggle(false);
      setValues(prev => ({
        ...prev,
        adAccounts: updatedAdAccounts,
        adTypes: updatedAdTypes,
        // Reset inventory when changing ad accounts
        inventory: {
          ...(prev.inventory ?? {}),
          placements: [],
        },
      }));
    }
  };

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
    <div>
      <div className={styles.container}>
        <div className={styles.sub_container}>
          <FormHeaderSnippet
            icon={<Landmark />}
            title="Ad Item Details"
            subTitle="Set precise displaying details for your ad item. *"
          />
          <div className={styles.placement_wrapper}>
            <InfoSupportTip tip="Set precise displaying details for your ad item. This helps organize and track ad item effectively" />
            <div className={styles.fields_wrapper}>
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
            </div>

            <div className={styles.fields_wrapper}>
              <Field
                label="Deal Type"
                errorMessage={(touched as any)?.dealType && (errors as any)?.dealType}
                required
                className={styles.field_item}
                moreInfo={
                  'Select the deal type for this ad item. Open Auction allows multiple channels and ad types, ' +
                  'while PMP and Preferred Deal require single selections and exclude Meta and Snapchat channels.'
                }
              >
                <div className={styles.deal_type_wrapper}>
                  <CarterSelect
                    value={values?.dealType || ''}
                    options={OffsiteDealTypeOptions.map(option => {
                      const availableDealTypes = getUnifiedFieldsAndValues(data, 'deal_type');
                      const isDisabled =
                        availableDealTypes.length > 0 && !availableDealTypes.some(dt => dt.value === option.value);
                      return {
                        ...option,
                        disabled: isViewMode || isDisabled,
                      };
                    })}
                    width="50%"
                    onChange={({ target }) => {
                      handleDealTypeChange(target.value);
                    }}
                    placeholder="Select Deal Type"
                    trimLabelLength={90}
                  />
                </div>
                {values?.dealType !== EnumDealType.OpenAuction && (
                  <InfoSupportTip
                    tip={`Deal type applies to only ${
                      filteredOpenChannels
                        .map(channel => channelDisplayNames[channel])
                        .filter(Boolean)
                        .join(', ') || Array.from(new Set(Object.values(channelDisplayNames))).join(', ')
                    }.
                  We currently do not support multiple Ad Type & Channel Selection for Deal Types other than Open Auction`}
                  />
                )}
              </Field>
            </div>

            {isDealTypeSelected && (
              <div className={styles.fields_wrapper_deal}>
                {(errors as any)?.dealDetail && typeof (errors as any)?.dealDetail === 'string' && (
                  <Typography variant="body-regular" color={carterColors['red-700']}>
                    {(errors as any)?.dealDetail}
                  </Typography>
                )}
                <Field
                  label="Deal IDs"
                  fullWidth
                  required
                  errorMessage={(touched as any)?.dealDetail?.dealIds && (errors as any)?.dealDetail?.dealIds}
                  moreInfo={
                    isPreferredDeal ? 'Enter the single Preferred Deal ID' : 'Enter one or multiple PMP Deal IDs'
                  }
                >
                  {isPreferredDeal ? (
                    <CarterInput
                      id="dealIds"
                      name="dealDetail.dealIds"
                      placeholder="Enter single Deal ID"
                      value={values?.dealDetail?.dealIds?.[0] || ''}
                      disabled={isViewMode}
                      onBlur={handleBlur}
                      onChange={e => {
                        setValues(prev => ({
                          ...prev,
                          dealDetail: {
                            price: prev?.dealDetail?.price,
                            exchange: prev?.dealDetail?.exchange,
                            dealIds: e.target.value ? [e.target.value] : [],
                          },
                        }));
                      }}
                    />
                  ) : (
                    <CarterChipInput
                      id="dealIds-chips"
                      name="dealDetail.dealIds"
                      placeholder="Enter Deal IDs"
                      chips={values?.dealDetail?.dealIds || []}
                      disabled={isViewMode}
                      onChipsChange={(newChips: string[]) => {
                        setValues(prev => ({
                          ...prev,
                          dealDetail: {
                            price: prev?.dealDetail?.price,
                            exchange: prev?.dealDetail?.exchange,
                            dealIds: newChips,
                          },
                        }));
                      }}
                      addButtonText="Add"
                      allowDuplicateChips={false}
                    />
                  )}
                </Field>
                <Field
                  label={isPreferredDeal ? 'Fixed Price' : 'Floor Price'}
                  className={styles.field_item}
                  required
                  errorMessage={(touched as any)?.dealDetail?.price && (errors as any)?.dealDetail?.price}
                  moreInfo={
                    isPreferredDeal
                      ? 'Agreed Preferred Deal price (buyer bids at this price) in dollars'
                      : 'Buyer-set minimum bid floor for PMP deals in dollars'
                  }
                >
                  <CarterInput
                    id="deal-price"
                    name="dealDetail.price"
                    type="number"
                    hideSpinButtons
                    value={values?.dealDetail?.price || ''}
                    disabled={isViewMode}
                    onBlur={handleBlur}
                    onChange={e => {
                      const value = e.target.value ? parseFloat(e.target.value) : undefined;
                      setValues(prev => ({
                        ...prev,
                        dealDetail: {
                          dealIds: prev?.dealDetail?.dealIds,
                          exchange: prev?.dealDetail?.exchange,
                          price: value,
                        },
                      }));
                    }}
                    placeholder={isPreferredDeal ? 'Enter fixed price' : 'Enter floor price'}
                    onKeyDown={evt => (evt.key === 'e' || evt.key === 'E') && evt.preventDefault()}
                    iconProps={{
                      start: [{ icon: <Typography>$</Typography> }],
                      end: [{ icon: <Typography variant="body-regular">USD</Typography> }],
                    }}
                  />
                </Field>
                <Field
                  label="Exchange"
                  className={styles.field_item}
                  required
                  errorMessage={(touched as any)?.dealDetail?.exchange && (errors as any)?.dealDetail?.exchange}
                  moreInfo="Select the ad exchange for this deal"
                >
                  <CarterSelect
                    id="deal-exchange"
                    name="dealDetail.exchange"
                    placeholder="Select exchange"
                    value={values?.dealDetail?.exchange?.[0] || ''}
                    disabled={isViewMode}
                    options={[
                      { label: 'Select exchange', value: '' },
                      { label: 'TripleLift', value: 'TRIPLELIFT' },
                    ]}
                    onChange={e => {
                      setValues(prev => ({
                        ...prev,
                        dealDetail: {
                          dealIds: prev?.dealDetail?.dealIds,
                          price: prev?.dealDetail?.price,
                          exchange: e.target.value ? [e.target.value] : [],
                        },
                      }));
                    }}
                  />
                </Field>
              </div>
            )}

            <Field
              label="Select Channels"
              errorMessage={touched.adAccounts && errors.adAccounts}
              required
              className={styles.field_item}
              moreInfo={
                isDealTypeSelected
                  ? 'For PMP and Preferred Deals, only one channel can be selected. Meta and Snapchat are not available.'
                  : 'Select which channels or DSPs you wish to run this Ad on. ' +
                    'Each requires a linked advertiser account and page ID. '
                // 'Use "All Channels" to enable all integrated accounts at once.'
              }
              /* COMMENTED AS PART OF DSP-1257 */
              // RightComponent={() => {
              //   // Hide "All Channels" toggle for PMP/Preferred Deal since only single selection is allowed
              //   if (isDealTypeSelected) return null;
              //   return (
              //     <div className={styles.switch_container}>
              //       <CarterSwitch
              //         id="select-all-channels"
              //         label="All Channels"
              //         name="select-all-channels"
              //         checked={isAllChannelSelected}
              //         onChange={e => handleAllChannelsToggle(e.target.checked)}
              //       />
              //     </div>
              //   );
              // }}
            >
              {values?.adAccounts?.find(el => el?.dspCode === ChannelCode.CarterDsp) && (
                <div className={styles.info_tip_wrapper}>
                  <InfoSupportTip tip="Note: If you choose the Carter Supply Channel, please avoid selecting any other channels." />
                </div>
              )}

              <ChannelSelector
                options={filteredChannels}
                onChannelToggle={handleChannelToggle}
                onSeatIdChange={handleSeatIdChange}
                selectedValues={values.adAccounts}
                disabledChannels={disabledChannelCodes}
              />
            </Field>

            <div className={styles.fields_wrapper}>
              <Field
                label="Ad Type"
                fullWidth
                required
                errorMessage={errors.adTypes}
                moreInfo={
                  isDealTypeSelected
                    ? 'For PMP and Preferred Deals, only one ad type can be selected.'
                    : 'Choose the ad format that best fits your creative need. ' +
                      'Each type determines the creative size, placement, and optimization options available.'
                }
                RightComponent={() => {
                  // Hide "All Ad Types" toggle for PMP/Preferred Deal
                  if (isDealTypeSelected) return null;
                  return (
                    <div className={styles.switch_container}>
                      <CarterSwitch
                        id="select-all-ads"
                        label="All Ad Types"
                        name="select-all-ads"
                        size="small"
                        checked={isAllAdTypesChecked}
                        disabled={isAllAdTypeToggleDisabled}
                        onChange={e => handleAllAdTypeChange(e.target.checked)}
                      />
                    </div>
                  );
                }}
              >
                <UnifiedAdTypePicker
                  multiple={!isDealTypeSelected}
                  withMargin={false}
                  options={adTypeOptions}
                  selected={values.adTypes ?? []}
                  handleAdSelect={item => {
                    setFieldValue('adTypes', item);
                  }}
                />
              </Field>
            </div>
            <div className={styles.fields_wrapper}>
              <Field
                label="Start and End Date"
                required
                fullWidth
                moreInfo={`The dates you select will be in ${timeZone} timezone. Make sure this timezone aligns with your intended schedule`}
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
                  onChange={handleDateRangeChange}
                />
              </Field>
              <Field
                label={UNIFIED_AD_ITEM_LABELS?.freqCap}
                className={styles.field_item}
                errorMessage={touched.frequencyCap && errors.frequencyCap}
                moreInfo="The frequency cap allows you to specify the maximum number of times a user is exposed to an ad per day."
              >
                <CarterInput
                  disabled={isViewMode}
                  name="frequencyCap"
                  id="frequencyCap"
                  type="number"
                  hideSpinButtons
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
                  iconProps={{ end: [{ icon: <Typography>Max Impression per Day</Typography> }] }}
                  onKeyDown={evt => (evt.key === 'e' || evt.key === 'E') && evt.preventDefault()}
                />
              </Field>
            </div>
          </div>
        </div>
      </div>

      <PrivacyComplianceSection isViewMode={isViewMode} />
      <div className={styles.navigate_to_next}>
        <Button
          icon={
            <ChevronRight
              color={
                validationErrors && validationErrors?.length > 0 ? carterColors['grey-600'] : carterColors['brand-600']
              }
            />
          }
          variant="tertiary"
          label="Save & Proceed"
          disabled={validationErrors && validationErrors?.length > 0}
          onClick={handleSaveAndProceed}
        >
          Save & Proceed
        </Button>
      </div>
    </div>
  );
};

export default DetailsForm;
