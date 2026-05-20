import { carterColors, CarterSwitch } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import { ChannelCode, UniversalFieldConfig } from 'types';
import { useFormikContext } from 'formik';
import ChannelSelector from '@/modules/campaign-forms/common/channel-selector/channel-selector.component';
import { MonitorSmartphone } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { UnifiedAdItemFormInput } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import {
  useAdTypePickerForSocialAd,
  useChannelPickerForSocialAd,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import Field from '@/components/field/field.component';
import styles from './unified-ad-item-channel-form.module.scss';

interface IUnifiedAdItemChannelForm {
  configData?: Array<UniversalFieldConfig>;
  isDealTypeSelected: boolean;
}

const UnifiedAdItemChannelForm: React.FC<IUnifiedAdItemChannelForm> = props => {
  const { configData, isDealTypeSelected } = props;
  const { values, touched, errors, setValues } = useFormikContext<UnifiedAdItemFormInput>();

  const { adItem } = useAdItemDetails();

  const { availableChannels, isAllChannelSelected, getChannelsForAllToggle } = useChannelPickerForSocialAd({
    values,
  });

  const { lockedAdTypes, getAdTypesForAllToggle, isChannelCompatibleWithLockedAdTypes } = useAdTypePickerForSocialAd({
    data: configData,
    adItem,
    values,
  });

  /** Channel codes already on the ad item or in the form — never gray them out for "ad type" compatibility. */
  const configuredChannelCodeSet = useMemo(() => {
    const codes = new Set<string>();
    (adItem?.adAccounts ?? []).forEach(acc => {
      if (acc?.dspCode) codes.add(String(acc.dspCode).toUpperCase());
    });
    (values?.adAccounts ?? []).forEach(acc => {
      if (acc?.dspCode) codes.add(String(acc.dspCode).toUpperCase());
    });
    return codes;
  }, [adItem?.adAccounts, values?.adAccounts]);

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

  // In edit mode, disable channels that don't support all locked ad types (but keep already-configured channels usable)
  const disabledChannelCodes = useMemo(() => {
    if (lockedAdTypes.length === 0) return [];
    return filteredChannels
      .filter(channel => {
        const code = channel.channelCode ? String(channel.channelCode).toUpperCase() : '';
        if (code && configuredChannelCodeSet.has(code)) return false;
        const channelAdTypes = channel.adTypes
          ?.filter((type): type is string => type != null)
          .map(type => type.toUpperCase());
        return !isChannelCompatibleWithLockedAdTypes(channelAdTypes);
      })
      .map(channel => channel.channelCode)
      .filter((code): code is string => Boolean(code));
  }, [
    filteredChannels,
    lockedAdTypes,
    isChannelCompatibleWithLockedAdTypes,
    configuredChannelCodeSet,
  ]);

  const handleAllChannelsToggle = (checked: boolean) => {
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
              seatId: firstSeatId === '' ? null : firstSeatId,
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

  const handleChannelToggle = (channelCode: string, seatId: string, enabled: boolean) => {
    if (enabled && lockedAdTypes.length > 0) {
      const normalized = channelCode ? String(channelCode).toUpperCase() : '';
      if (!normalized || !configuredChannelCodeSet.has(normalized)) {
        const channel = filteredChannels.find(
          ch => String(ch.channelCode ?? '').toUpperCase() === normalized,
        );
        const channelAdTypes = channel?.adTypes
          ?.filter((type): type is string => type != null)
          .map(type => type.toUpperCase());

        if (!isChannelCompatibleWithLockedAdTypes(channelAdTypes)) {
          return;
        }
      }
    }

    setValues(prev => ({
      ...prev,
      adAccounts: isDealTypeSelected
        ? enabled
          ? [{ adAccount: seatId, dspCode: channelCode, seatId: seatId === '' ? null : seatId }]
          : []
        : enabled
        ? (prev.adAccounts ?? [])
            .filter(prevItem => prevItem.dspCode !== channelCode)
            .concat({ adAccount: seatId, dspCode: channelCode, seatId: seatId === '' ? null : seatId })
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
              seatId: seatId === '' ? null : seatId,
            }
          : acc,
      ),
    }));
  };

  return (
    <FormCardLayout
      headerProps={{
        icon: <MonitorSmartphone color={carterColors['yellow-500']} />,
        iconVariant: 'warning',
        title: 'Channel',
        subTitle: 'Toggle on the channels you want this ad item to run on',
      }}
    >
      <div className={styles.container}>
        <Field
          label="Select Channels"
          errorMessage={touched.adAccounts && errors.adAccounts}
          required
          moreInfo={
            isDealTypeSelected
              ? 'For PMP and Preferred Deals, only one channel can be selected. Meta and Snapchat are not available.'
              : 'Select which channels or DSPs you wish to run this Ad on. ' +
                'Each requires a linked advertiser account and page ID. '
            // 'Use "All Channels" to enable all integrated accounts at once.'
          }
          RightComponent={() => {
            if (isDealTypeSelected) return null;
            return (
              <CarterSwitch
                id="select-all-channels"
                label="All Channels"
                size="small"
                name="select-all-channels"
                checked={isAllChannelSelected}
                onChange={e => handleAllChannelsToggle(e.target.checked)}
              />
            );
          }}
        >
          <ChannelSelector
            options={filteredChannels}
            onChannelToggle={handleChannelToggle}
            onSeatIdChange={handleSeatIdChange}
            selectedValues={values.adAccounts}
            disabledChannels={disabledChannelCodes}
          />
        </Field>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAdItemChannelForm;
