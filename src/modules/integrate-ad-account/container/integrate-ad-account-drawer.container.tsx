import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Dialog, DialogContent, DialogTitle } from '@mui/material';
import { ChannelCode, DspChannelResponse } from 'types';
import { Button, CarterCheckbox, carterColors, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import Image from 'next/image';
import { CheckCheck, X } from 'lucide-react';
import { PanelLeft } from '@/lib/icons';
import InfoSupportTip from '@/modules/social-campaign-forms/common/info-support-tip/info-support-tip.component';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { showAlert } from '@/redux/actions';
import { DSP_CHANNELS } from '@/common/constants';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { BASE_PAGINATION } from '@/common/helpers';
import styles from '../styles/integrate-ad-account.module.scss';
import { DspAccountFormInput } from '../helper/ad-account-form.types';
import { AdAccountProvider } from '../context/ad-account.provider';
import AdAccountForm from '../component/ad-account-form.component';
import AdAccountHeader from '../component/ad-account-header.component';
import AdAccountFooter from '../component/ad-account-footer.component';
import ShyftLogo from '../../../assets/images/shyft_symbol.svg';

const CarterSeatButton = ({
  handleActivateSeat,
  hasAcceptedTerms,
}: {
  handleActivateSeat: (values: DspAccountFormInput) => void;
  hasAcceptedTerms: boolean;
}) => {
  const { values } = useFormikContext<DspAccountFormInput>();

  if (values.isCarterAdAccount) {
    return (
      <Button label="Seat Connected" variant="active" size="small" disabled={true} className={styles.activate_button} />
    );
  }

  return (
    <Button
      label="Activate Seat"
      variant="primary"
      onClick={() => handleActivateSeat(values)}
      size="small"
      disabled={!hasAcceptedTerms}
      className={styles.activate_button}
    />
  );
};

const CarterSeatFooter = ({
  dspData,
  channelCode,
  handleCarterSeatSetup,
}: {
  dspData?: DspChannelResponse | null | undefined;
  channelCode: string;
  handleCarterSeatSetup: () => void;
}) => {
  const { values } = useFormikContext<DspAccountFormInput>();

  const hasNoAdAccount = !dspData?.content?.find(channel => channel?.code === channelCode)?.adAccountId;

  if (hasNoAdAccount || values.isCarterAdAccount) {
    return (
      <div className={styles.carter_seat_footer}>
        <div className={styles.carter_seat_footer_content}>
          <Typography variant="body-semibold">Carter Seat</Typography>
          <Typography variant="caption-regular" color="text-700">
            Simplify ad management by running campaigns through a Carter Seat when no valid social media account is
            connected. Carter Seats act as proxy accounts for uninterrupted campaign execution.
          </Typography>
        </div>
        <div className={styles.carter_seat_footer_actions}>
          <Button
            label={values.isCarterAdAccount ? 'Seat Connected' : 'Setup Carter Seat'}
            variant={values.isCarterAdAccount ? 'active' : 'primary'}
            icon={
              values.isCarterAdAccount ? (
                <CheckCheck size={16} />
              ) : (
                <Image src={ShyftLogo} alt="shyft-logo" height={16} width={16} />
              )
            }
            iconPosition="left"
            size="small"
            style={
              values.isCarterAdAccount
                ? {
                    background: carterColors['green-500'],
                    color: carterColors['white'],
                  }
                : {}
            }
            onClick={values.isCarterAdAccount ? undefined : handleCarterSeatSetup}
          />
        </div>
      </div>
    );
  }

  return null;
};

interface IntegrateAdAccountDrawerProps {
  channelCode: string;
  onClose: () => void;
  onSuccess?: () => void;
}

const IntegrateAdAccountDrawer: React.FC<IntegrateAdAccountDrawerProps> = ({ channelCode, onClose, onSuccess }) => {
  const { termsAndConditionCarterSeat } = useConfigs();
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);
  const dspAccountService = useMemo(() => new DSPChannelsService(), []);
  const [isCarterSeatDialogVisible, setIsCarterSeatDialogVisible] = useState<boolean>(false);

  const [hasAcceptedTerms, setHasAcceptedTerms] = useState<boolean>(false);

  const { data: dspData } = useSWR(
    { key: 'dsp-channels' },
    () =>
      dspChannelsService.getDSPChannels({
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
      const response = await dspAccountService.addAdAccount({
        account: { ...payload, isInternalAdAccount: values?.isCarterAdAccount || false },
      });
      if (response) {
        showAlert({
          variant: AlertVariant.SUCCESS,
          title: `Ad Account added successfully`,
        });

        if (channelCode === ChannelCode.Snapchat) {
          const redirectToSnapAuthResponse = await dspAccountService.oauth2LoginProvider(
            ChannelCode.Snapchat,
            values.seatId,
          );
          if (redirectToSnapAuthResponse?.completeRedirectUrl) {
            window.location.href = redirectToSnapAuthResponse.completeRedirectUrl;
          } else {
            onSuccess?.();
            onClose();
          }
        } else if (channelCode === ChannelCode.Tiktok) {
          const redirectToTikTokAuthResponse = await dspAccountService.oauth2LoginProvider(
            ChannelCode.Tiktok,
            values.seatId,
          );
          if (redirectToTikTokAuthResponse?.completeRedirectUrl) {
            window.location.href = redirectToTikTokAuthResponse.completeRedirectUrl;
          } else {
            onSuccess?.();
            onClose();
          }
        } else {
          onSuccess?.();
          onClose();
        }
      }
    } catch (error) {
      console.error('Failed to save ad account:', error);
      showAlert({
        variant: 'danger',
        title: 'Failed to save ad account',
      });
    }
  };

  const handleCarterSeatDialogClose = () => {
    setIsCarterSeatDialogVisible(false);
    setHasAcceptedTerms(false);
  };

  const handleCarterSeatSetup = () => {
    setIsCarterSeatDialogVisible(true);
  };

  const handleTermsAcceptance = (e: React.ChangeEvent<HTMLInputElement>) => {
    setHasAcceptedTerms(e.target.checked);
  };

  const handleActivateSeat = async (values: DspAccountFormInput) => {
    if (hasAcceptedTerms) {
      try {
        const transformedBrandIds =
          Array.isArray(values.brandIds) && values.brandIds.length > 0
            ? values.brandIds.map((el: any) => el.value)
            : undefined;
        const response = await dspAccountService.addAdAccount({
          account: {
            isInternalAdAccount: true,
            channelCode: channelCode,
            brandIds: transformedBrandIds,
          },
        });
        if (response) {
          showAlert({
            variant: AlertVariant.SUCCESS,
            title: `Carter Seat activated successfully`,
          });
          setIsCarterSeatDialogVisible(false);
          setHasAcceptedTerms(false);
          onSuccess?.();
          onClose();
        }
      } catch (error) {
        console.error('Failed to activate Carter Seat:', error);
        showAlert({
          variant: 'danger',
          title: 'Failed to activate Carter Seat',
        });
      }
    }
  };

  const selectedDSP = DSP_CHANNELS[channelCode as keyof typeof DSP_CHANNELS] || channelCode;
  const selectedDSPLogo = dspData?.content?.find(channel => channel?.code === channelCode)?.logoUrl || '';

  return (
    <div className={styles.drawer_container}>
      <div className={styles.drawer_header}>
        <Typography variant="subtitle-semibold">{selectedDSP} Integration</Typography>
        <X size={20} onClick={onClose} />
      </div>
      <AdAccountProvider onSubmit={handleAdAccountSubmit} channelCode={channelCode}>
        <>
          <section>
            <AdAccountHeader logoUrl={selectedDSPLogo} selectedDSP={selectedDSP} />
            <div className={styles.info}>
              <InfoSupportTip
                tip={`To run ads on ${selectedDSP}, link your ad account securely.
            This enables one-click publishing of your campaigns and streamline Ad campaign deployment.`}
              />
            </div>
            <AdAccountForm />
            <CarterSeatFooter
              dspData={dspData}
              channelCode={channelCode}
              handleCarterSeatSetup={handleCarterSeatSetup}
            />
            <AdAccountFooter onClose={onClose} />
          </section>

          <Dialog
            open={isCarterSeatDialogVisible}
            onClose={handleCarterSeatDialogClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
              className: styles.carter_seat_dialog_paper,
            }}
            slotProps={{
              backdrop: {
                classes: {
                  root: styles.backdrop_container,
                },
              },
            }}
          >
            <DialogTitle className={styles.carter_seat_dialog_title}>
              <div className={styles.carter_seat_header}>
                <div className={styles.carter_seat_title_content}>
                  <div>
                    <PanelLeft size={32} className={styles.carter_seat_icon} />
                  </div>
                  <Typography variant="body-large-semibold">Setup Carter Seat</Typography>
                </div>
                <div className={styles.carter_seat_action_button}>
                  <Button label="Cancel" size="small" variant="tertiary" onClick={handleCarterSeatDialogClose} />
                  <CarterSeatButton handleActivateSeat={handleActivateSeat} hasAcceptedTerms={hasAcceptedTerms} />
                </div>
              </div>
            </DialogTitle>

            <DialogContent className={styles.carter_seat_dialog_content}>
              <div className={styles.carter_seat_pdf_container}>
                <iframe
                  title="carter seat setup guide"
                  className={styles.carter_seat_iframe}
                  src={termsAndConditionCarterSeat}
                />
              </div>

              <div className={styles.carter_seat_terms_section}>
                <CarterCheckbox
                  label="I have read and accepted the Terms & Conditions to use the Carter Seat."
                  id="carter-seat-terms"
                  variant="DEFAULT"
                  checked={hasAcceptedTerms}
                  onChange={handleTermsAcceptance}
                  className={styles.carter_seat_checkbox}
                />
              </div>
            </DialogContent>
          </Dialog>
        </>
      </AdAccountProvider>
    </div>
  );
};

export default IntegrateAdAccountDrawer;
