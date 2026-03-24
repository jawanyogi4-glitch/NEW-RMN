import { Button, carterColors, CarterSwitch, Typography } from 'shyftlabs-dsl';
import { useMemo, useCallback, useState } from 'react';
import useSWR from 'swr';
import { Link2Icon } from 'lucide-react';
import { useRouter } from 'next/router';
import { DspAccount, DspChannel, StatusType } from 'types';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { showAlert } from '@/redux/actions';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { Drawer } from '@/lib/material-ui';
import IntegrateAdAccountDrawer from '@/modules/integrate-ad-account/container/integrate-ad-account-drawer.container';
import styles from '../styles/social-integrations.module.scss';

const IntegratedChannels = () => {
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);
  const { push } = useRouter();
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
  const [selectedChannelCode, setSelectedChannelCode] = useState<string>('');

  const { data: dspData, mutate: mutateDspChannels } = useSWR(
    { key: 'dsp-channels' },
    () =>
      dspChannelsService.getDSPChannels({
        page: 1,
        pageSize: 20,
        filters: {},
        sort: '',
      }),
    { revalidateOnFocus: false },
  );

  const { data: adAccounts, mutate: mutateAdAccounts } = useSWR(
    { key: 'ad-accounts' },
    () =>
      dspChannelsService.getAllAdAccounts(
        {},
        {
          silent: true,
        },
      ),
    { revalidateOnFocus: false },
  );

  const getAccountDetails = useCallback(
    (channelCode: string): DspAccount | null =>
      adAccounts?.data?.adAccounts?.find(item => item.channelCode === channelCode) || null,
    [adAccounts],
  );

  // Handle account status toggle
  const pauseAccount = useCallback(
    async (id: string, status: StatusType) => {
      try {
        const newStatus = status === StatusType.Active ? StatusType.Inactive : StatusType.Active;
        const response = await dspChannelsService.updateAccountStatus({ id, status: newStatus });
        if (response) {
          mutateDspChannels();
          mutateAdAccounts();
          showAlert({
            variant: AlertVariant.SUCCESS,
            title: 'Account status updated successfully',
          });
        }
      } catch (_error) {
        showAlert({
          variant: 'danger',
          title: 'Error updating account status',
        });
      }
    },
    [dspChannelsService, mutateDspChannels, mutateAdAccounts],
  );

  // Handle drawer open/close
  const handleOpenDrawer = useCallback((channelCode: string) => {
    setSelectedChannelCode(channelCode);
    setIsDrawerVisible(true);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerVisible(false);
    setSelectedChannelCode('');
  }, []);

  const handleIntegrationSuccess = useCallback(() => {
    mutateDspChannels();
    mutateAdAccounts();
  }, [mutateDspChannels, mutateAdAccounts]);

  const renderChannelCard = useCallback(
    (channel: DspChannel) => {
      const accountDetails = getAccountDetails(channel.code);
      const status = accountDetails?.status;

      const handleCardClick = () => {
        if (channel.adAccountId) {
          push({
            pathname: `/integrations/${
              adAccounts?.data?.adAccounts?.find((el): el is DspAccount => el?.channelCode === channel.code)?.id
            }`,
          });
        }
      };

      return (
        <div
          className={styles.dsp_card}
          key={channel.id}
          onClick={handleCardClick}
          style={channel.adAccountId ? { cursor: 'pointer' } : undefined}
        >
          <div className={styles.card_header}>
            <div className={styles.logo_section}>
              <img src={channel.logoUrl || ''} alt={`${channel.name} logo`} />
              <div className={styles.platform_info}>
                <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                  {channel.name}
                </Typography>
                <Typography variant="body-regular" color={carterColors['text-600']}>
                  {channel.adAccountId ? channel.adAccountId : channel?.information}
                </Typography>
              </div>
            </div>
          </div>

          {channel.adAccountId ? (
            <div className={styles.action_container} onClick={e => e.stopPropagation()}>
              <CarterSwitch
                checked={status === StatusType.Active}
                id="channel-status"
                onChange={() =>
                  pauseAccount(accountDetails?.id as string, (status as StatusType) || StatusType.Inactive)
                }
              />
            </div>
          ) : (
            channel.isEnabled && (
              <Button
                variant="tertiary"
                size="small"
                icon={<Link2Icon size={16} />}
                iconPosition="left"
                label="Connect"
                onClick={e => {
                  e.stopPropagation();
                  handleOpenDrawer(channel.code);
                }}
                className={styles.connect_button}
              />
            )
          )}
        </div>
      );
    },
    [getAccountDetails, pauseAccount, push, adAccounts, handleOpenDrawer],
  );

  return (
    <div className={styles.dsp_container}>
      <Typography variant="subtitle-semibold">Connect Your Ad Accounts</Typography>
      <div className={styles.dsp_cards}>
        {dspData?.content?.filter((el): el is DspChannel => el != null).map(renderChannelCard)}
      </div>
      <Drawer
        anchor="right"
        onClose={handleCloseDrawer}
        open={isDrawerVisible}
        sx={{
          '& .MuiDrawer-paper': {
            borderRadius: 2,
            width: '928px',
            mx: 2,
            mt: 2,
            mb: 2,
            maxHeight: 'calc(100vh - 64px)',
            boxSizing: 'border-box',
          },
        }}
      >
        {selectedChannelCode && (
          <IntegrateAdAccountDrawer
            channelCode={selectedChannelCode}
            onClose={handleCloseDrawer}
            onSuccess={handleIntegrationSuccess}
          />
        )}
      </Drawer>
    </div>
  );
};

export default IntegratedChannels;
