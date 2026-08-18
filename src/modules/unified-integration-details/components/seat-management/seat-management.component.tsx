import { useMemo } from 'react';
import Image from 'next/image';
import useSWR from 'swr';
import { FormikProvider, useFormik } from 'formik';
import { Button, Callout, Typography, carterColors, showSnackbar } from 'carter-dsl';
import { ChannelCode, DspAccount } from 'types';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { BASE_PAGINATION, bytesToBase64 } from '@/common/helpers';
import { getUnifiedAccountSchema, getCarterAccountSchema } from '@/common/schemas/ad-account.schema.yup';
import { closeCarterDialog, showCarterDialog } from '@/redux/actions';
import { CheckCheckIcon } from '@/lib/icons';
import ShyftLogo from '@/assets/images/shyft_symbol.svg';
import { DspAccountFormInput } from '../../helper/ad-account-form.types';
import AdAccountForm from './components/ad-account-form.component';
import {
  ACTIVATE_CARTER_SEAT_ACTION_ID,
  CarterSeatSetupContent,
} from './components/carter-seat-setup-dialog.component';
import styles from './seat-management.module.scss';

interface SeatManagementProps {
  channelCode: string;
  channelName: string;
  onClose: () => void;
  onSuccess?: () => void;
  editData?: DspAccount | null;
}

const getEmptyValues = (channelCode: string): DspAccountFormInput => ({
  orgName: '',
  adAccountId: '',
  pixelId: '',
  channelCode,
  adAccountSecret: '',
  allowAllBrands: false,
  brandIds: [],
  metadata: {
    yahooAdvertiserId: '',
    instagramAccountId: '',
    facebookPageId: '',
    snapAdAccount: '',
    snapProfileId: '',
    dv360AdvertiserId: '',
  },
  seatId: '',
  seatDescription: '',
  tikTokAdvertiserId: '',
  seedId: '',
  walmartOnsiteAdvertiserId: '',
  walmartOnsiteKeyVersion: '',
  walmartOnsitePrivateKey: '',
  isCarterAdAccount: false,
});

const mapEditDataToValues = (channelCode: string, editData: DspAccount): DspAccountFormInput => ({
  ...getEmptyValues(channelCode),
  orgName: editData.orgName || '',
  adAccountId: editData.adAccountId || '',
  pixelId: editData.pixelId || '',
  logoUrl: editData.logoUrl || '',
  allowAllBrands: !(editData.brands?.length && editData.brands.length > 0),
  brandIds: (editData.brands?.map(user => ({
    id: user.id,
    label: user.name,
    value: user.id,
  })) ?? []) as any[],
  metadata: {
    yahooAdvertiserId: editData.metadata?.yahooAdvertiserId || '',
    instagramAccountId: editData.metadata?.instagramAccountId || '',
    facebookPageId: editData.metadata?.facebookPageId || '',
    snapAdAccount: (editData.metadata as any)?.snapAdAccount || '',
    snapProfileId: (editData.metadata as any)?.snapProfileId || '',
    dv360AdvertiserId: editData.metadata?.dv360AdvertiserId || '',
  },
  seatId: editData.seatId || '',
  seedId: (editData.metadata as any)?.seedId || '',
  tikTokAdvertiserId: (editData.metadata as any)?.tikTokAdvertiserId || '',
  walmartOnsiteAdvertiserId: (editData.metadata as any)?.walmartOnsiteAdvertiserId || '',
  walmartOnsiteKeyVersion: (editData.metadata as any)?.walmartOnsiteKeyVersion || '',
  walmartOnsitePrivateKey: (editData.metadata as any)?.walmartOnsitePrivateKey || '',
  seatDescription: editData.seatDescription || '',
  isCarterAdAccount: editData.isCarterAdAccount || false,
});

const OAUTH_CHANNELS = new Set<ChannelCode>([
  ChannelCode.Snapchat,
  ChannelCode.Tiktok,
  ChannelCode.MetaFacebook,
  ChannelCode.MetaInstagram,
  ChannelCode.Youtube,
  ChannelCode.AmazonDsp,
]);

const encodeAmazonDspState = (redirectUrl: string): string => {
  try {
    const url = new URL(redirectUrl);
    const state = url.searchParams.get('state');
    if (state) {
      url.searchParams.set('state', bytesToBase64(new TextEncoder().encode(state)));
    }
    return url.toString();
  } catch (error) {
    console.error('Failed to base64-encode Amazon DSP OAuth state', error);
    return redirectUrl;
  }
};

/** Returns true when the browser is navigating away to the provider's consent screen. */
const redirectToOauthProvider = async (service: DSPChannelsService, channelCode: string, seatId: string) => {
  const normalizedCode = (channelCode?.toUpperCase?.() ?? '') as ChannelCode;
  if (!OAUTH_CHANNELS.has(normalizedCode)) {
    return false;
  }

  const auth = await service.oauth2LoginProvider(normalizedCode, seatId);
  if (!auth?.completeRedirectUrl) {
    return false;
  }

  window.location.href =
    normalizedCode === ChannelCode.AmazonDsp
      ? encodeAmazonDspState(auth.completeRedirectUrl)
      : auth.completeRedirectUrl;
  return true;
};

const SeatManagement: React.FC<SeatManagementProps> = ({ channelCode, channelName, onClose, onSuccess, editData }) => {
  const dspAccountService = useMemo(() => new DSPChannelsService(), []);
  const isEditMode = !!editData && !!editData.seatId;
  const isEditingIntegrationAccount = Boolean(editData?.id && editData?.seatId);

  const { data: dspData } = useSWR(
    { key: 'dsp-channels' },
    () =>
      dspAccountService.getDSPChannels({
        ...BASE_PAGINATION,
      }),
    { revalidateOnFocus: false },
  );

  const { data: sitemapConfig, isLoading: isSitemapLoading } = useSWR(
    { key: 'offsite-sitemap-config', channelCode },
    () =>
      dspAccountService.findOffsiteSitemap(
        {
          page: 'INTEGRATION',
          filter: {
            dspCode: channelCode,
          },
        },
        { silent: true },
      ),
    { revalidateOnFocus: false },
  );

  const initialValues = useMemo(
    () => (editData ? mapEditDataToValues(channelCode, editData) : getEmptyValues(channelCode)),
    [channelCode, editData],
  );

  const validationSchema = useMemo(
    () =>
      channelCode === ChannelCode.CarterDsp
        ? getCarterAccountSchema(sitemapConfig, isSitemapLoading, isEditingIntegrationAccount)
        : getUnifiedAccountSchema(isEditingIntegrationAccount, sitemapConfig, isSitemapLoading),
    [channelCode, sitemapConfig, isSitemapLoading, isEditingIntegrationAccount],
  );

  const handleAdAccountSubmit = async (values: DspAccountFormInput) => {
    const submitValues =
      channelCode === ChannelCode.CarterDsp
        ? ({
            seatId: values.seatId,
            seatDescription: values.seatDescription,
            brandIds: values.brandIds,
            isCarterAdAccount: true,
            channelCode,
          } as DspAccountFormInput)
        : values;

    const transformedUsers = submitValues.brandIds?.map((item: any) => item.value);
    let formValues = { ...submitValues, brandIds: transformedUsers };
    let { allowAllBrands: _allowAllBrands, logoUrl: _logoUrl, ...payload } = formValues;

    delete payload.isCarterAdAccount;

    try {
      let response;

      if (isEditMode && editData?.id) {
        const updatePayload: any = {
          ...payload,
        };

        delete updatePayload.adAccountId;
        delete updatePayload.channelCode;

        response = await dspAccountService.updateAdAccount({
          id: Number(editData.id),
          account: updatePayload,
        });
      } else {
        response = await dspAccountService.addAdAccount({
          account: { ...payload, isInternalAdAccount: values?.isCarterAdAccount || false },
        });
      }

      if (response) {
        showSnackbar({
          message: `Seat ${isEditMode ? 'updated' : 'added'} successfully`,
          type: 'success',
        });

        const redirected = await redirectToOauthProvider(dspAccountService, channelCode, values.seatId as string);
        if (redirected) {
          return;
        }

        onSuccess?.();
        onClose();
      }
    } catch (error) {
      console.error(`Failed to ${isEditMode ? 'update' : 'add'} seat:`, error);
      showSnackbar({
        message: `Failed to ${isEditMode ? 'update' : 'add'} seat`,
        type: 'error',
      });
    }
  };

  const formik = useFormik<DspAccountFormInput>({
    initialValues,
    validationSchema,
    enableReinitialize: true,
    onSubmit: handleAdAccountSubmit,
  });

  const selectedChannel = dspData?.content?.find(channel => channel?.code === channelCode);
  const selectedDSPLogo = selectedChannel?.logoUrl || '';
  const hasNoAdAccount = !selectedChannel?.adAccountId;
  const isCarterSeat = Boolean(formik.values.isCarterAdAccount);
  const showCarterSeatBanner = channelCode !== ChannelCode.CarterDsp && (hasNoAdAccount || isCarterSeat);

  const handleActivateCarterSeat = async () => {
    try {
      const brandIds =
        Array.isArray(formik.values.brandIds) && formik.values.brandIds.length > 0
          ? formik.values.brandIds.map((el: any) => el.value)
          : undefined;

      const response = await dspAccountService.addAdAccount({
        account: {
          isInternalAdAccount: true,
          channelCode,
          brandIds,
        },
      });

      if (response) {
        showSnackbar({
          message: 'Carter Seat activated successfully',
          type: 'success',
        });
        closeCarterDialog();
        onSuccess?.();
        onClose();
      }
    } catch (error) {
      console.error('Failed to activate Carter Seat:', error);
      showSnackbar({
        message: 'Failed to activate Carter Seat',
        type: 'error',
      });
    }
  };

  const handleCarterSeatSetup = () => {
    showCarterDialog({
      testId: 'setup-carter-seat-dialog',
      title: 'Setup Carter Seat',
      width: 'lg',
      closeOnAction: false,
      Content: CarterSeatSetupContent,
      actions: [
        {
          id: 'cancel',
          children: 'Cancel',
          variant: 'secondary',
          onClick: () => closeCarterDialog(),
        },
        {
          id: ACTIVATE_CARTER_SEAT_ACTION_ID,
          children: 'Activate Seat',
          variant: 'primary',
          disabled: true,
          onClick: handleActivateCarterSeat,
        },
      ],
    });
  };

  return (
    <FormikProvider value={formik}>
      <div className={styles.drawer_container}>
        <section className={styles.body}>
          <div className={styles.body_card}>
            <div className={styles.channel_row}>
              {selectedDSPLogo ? (
                <Image src={selectedDSPLogo} alt={channelName} height={48} width={48} unoptimized />
              ) : null}
              <Typography variant="body-strong">{channelName}</Typography>
            </div>
            {!isEditMode && (
              <Callout
                variant="success"
                title={`Connect your ${channelName} account`}
                description={
                  `To run ads on ${channelName}, link your ad account securely. ` +
                  'This enables one-click publishing of your campaigns and streamline Ad campaign deployment.'
                }
              />
            )}
            <AdAccountForm channelCode={channelCode} isEditingIntegrationAccount={isEditingIntegrationAccount} />
          </div>
        </section>
        {showCarterSeatBanner && (
          <div className={styles.carter_seat_banner}>
            <div className={styles.carter_seat_banner_content}>
              <Typography variant="body-strong">Carter Seat</Typography>
              <Typography variant="label-default" color={carterColors['text-secondary']}>
                Simplify ad management by running campaigns through a Carter Seat when no valid social media account is
                connected. Carter Seats act as proxy accounts for uninterrupted campaign execution.
              </Typography>
            </div>
            <div className={styles.carter_seat_banner_actions}>
              <Button
                variant="primary"
                color={isCarterSeat ? 'positive' : undefined}
                size="small"
                disabled={isCarterSeat}
                startIcon={
                  isCarterSeat ? <CheckCheckIcon size={16} /> : <Image src={ShyftLogo} alt="" height={16} width={16} />
                }
                onClick={isCarterSeat ? undefined : handleCarterSeatSetup}
              >
                {isCarterSeat ? 'Seat Connected' : 'Setup Carter Seat'}
              </Button>
            </div>
          </div>
        )}
        <div className={styles.footer}>
          <div className={styles.footer_actions}>
            <Button variant="secondary" size="small" type="button" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="small"
              type="button"
              disabled={!formik.isValid || !formik.dirty}
              onClick={() => formik.submitForm()}
            >
              {isEditMode ? 'Update' : 'Confirm Integration'}
            </Button>
          </div>
        </div>
      </div>
    </FormikProvider>
  );
};

export default SeatManagement;
