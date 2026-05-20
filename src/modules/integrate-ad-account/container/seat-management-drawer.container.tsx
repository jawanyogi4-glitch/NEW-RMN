import { useMemo } from 'react';
import useSWR from 'swr';
import { ChannelCode, DspAccount } from 'types';
import InfoSupportTip from '@/modules/social-campaign-forms/common/info-support-tip/info-support-tip.component';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { showAlert } from '@/redux/actions';
import { BASE_PAGINATION } from '@/common/helpers';
import styles from '../styles/integrate-ad-account.module.scss';
import { DspAccountFormInput } from '../helper/ad-account-form.types';
import { AdAccountProvider } from '../context/ad-account.provider';
import AdAccountForm from '../component/ad-account-form.component';
import AdAccountHeader from '../component/ad-account-header.component';
import AdAccountFooter from '../component/ad-account-footer.component';

interface SeatManagementDrawerProps {
  channelCode: string;
  channelName: string;
  onClose: () => void;
  onSuccess?: () => void;
  editData?: DspAccount | null;
}

const SeatManagementDrawer: React.FC<SeatManagementDrawerProps> = ({
  channelCode,
  channelName,
  onClose,
  onSuccess,
  editData,
}) => {
  const dspAccountService = useMemo(() => new DSPChannelsService(), []);
  // Edit mode is when editData has a valid ID AND seatId is not empty
  const isEditMode = !!editData && !!editData.seatId;

  const { data: dspData } = useSWR(
    { key: 'dsp-channels' },
    () =>
      dspAccountService.getDSPChannels({
        ...BASE_PAGINATION,
      }),
    { revalidateOnFocus: false },
  );

  const handleAdAccountSubmit = async (values: DspAccountFormInput) => {
    const transformedUsers = values.brandIds?.map((item: any) => item.value);

    let formValues = { ...values, brandIds: transformedUsers };
    let { allowAllBrands: _allowAllBrands, logoUrl: _logoUrl, ...payload } = formValues;

    delete payload.isCarterAdAccount;

    try {
      if (isEditMode && editData?.id) {
        // Update existing seat
        const updatePayload: any = {
          ...payload,
        };

        // Remove fields that shouldn't be in update
        delete updatePayload.adAccountId;
        delete updatePayload.channelCode;

        const response = await dspAccountService.updateAdAccount({
          id: Number(editData.id),
          account: updatePayload,
        });

        if (response) {
          showAlert({
            variant: AlertVariant.SUCCESS,
            title: `Seat updated successfully`,
          });

          const normalizedCode = (channelCode?.toUpperCase?.() ?? '') as ChannelCode;
          const oauthChannels: ChannelCode[] = [
            ChannelCode.Snapchat,
            ChannelCode.Tiktok,
            ChannelCode.MetaFacebook,
            ChannelCode.MetaInstagram,
          ];
          if (oauthChannels.includes(normalizedCode)) {
            const auth = await dspAccountService.oauth2LoginProvider(normalizedCode, values.seatId as string);
            if (auth?.completeRedirectUrl) {
              window.location.href = auth.completeRedirectUrl;
              return;
            }
          }

          onSuccess?.();
          onClose();
        }
      } else {
        // Add new seat
        const response = await dspAccountService.addAdAccount({
          account: { ...payload, isInternalAdAccount: values?.isCarterAdAccount || false },
        });

        if (response) {
          showAlert({
            variant: AlertVariant.SUCCESS,
            title: `Seat added successfully`,
          });

          const normalizedCode = (channelCode?.toUpperCase?.() ?? '') as ChannelCode;
          const oauthChannels: ChannelCode[] = [
            ChannelCode.Snapchat,
            ChannelCode.Tiktok,
            ChannelCode.MetaFacebook,
            ChannelCode.MetaInstagram,
          ];
          if (oauthChannels.includes(normalizedCode)) {
            const auth = await dspAccountService.oauth2LoginProvider(normalizedCode, values.seatId as string);
            if (auth?.completeRedirectUrl) {
              window.location.href = auth.completeRedirectUrl;
              return;
            }
          }

          onSuccess?.();
          onClose();
        }
      }
    } catch (error) {
      console.error(`Failed to ${isEditMode ? 'update' : 'add'} seat:`, error);
      showAlert({
        variant: 'danger',
        title: `Failed to ${isEditMode ? 'update' : 'add'} seat`,
      });
    }
  };

  const selectedDSPLogo = dspData?.content?.find(channel => channel?.code === channelCode)?.logoUrl || '';

  return (
    <div className={styles.drawer_container}>
      <AdAccountProvider onSubmit={handleAdAccountSubmit} channelCode={channelCode} editData={editData}>
        <section>
          <AdAccountHeader logoUrl={selectedDSPLogo} selectedDSP={channelName} />
          <div className={styles.info}>
            <InfoSupportTip
              tip={`${
                isEditMode
                  ? 'Update the seat details below'
                  : 'To run ads on ' + channelName + ', link your ad account securely'
              }. This enables one-click publishing of your campaigns and streamline Ad campaign deployment.`}
            />
          </div>
          <AdAccountForm />
          <AdAccountFooter onClose={onClose} isEditMode={isEditMode} />
        </section>
      </AdAccountProvider>
    </div>
  );
};

export default SeatManagementDrawer;
