import { CarterDrawer } from 'shyftlabs-dsl';
import { useMemo, useCallback, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { DspChannel, StatusType } from 'types';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { showAlert } from '@/redux/actions';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import IntegrateAdAccountDrawer from '@/modules/integrate-ad-account/container/integrate-ad-account-drawer.container';
import ROUTES from '@/common/routes';
import styles from '../styles/social-integrations.module.scss';
import IntegrationChannelCard from './integration-channel-card/integration-channel-card.component';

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

  const onEditClick = (channel: DspChannel) => {
    if (channel.code) {
      push({ pathname: `${ROUTES.OFFSITE_INTEGRATIONS}/${channel.code}` });
    }
  };

  // Handle account status toggle
  const onToggleStatus = async (channel: string, status: StatusType) => {
    try {
      const response = await dspChannelsService.updateAccountStatus({ channel, status });
      if (response?.data?.updateAdAccountStatus) {
        mutateDspChannels();
        showAlert({
          variant: AlertVariant.SUCCESS,
          title: `${status === StatusType.Active ? 'Channel resumed successfully' : 'Channel paused successfully'}`,
        });
      }
    } catch (error) {
      showAlert({
        variant: 'danger',
        title: error instanceof Error ? error.message : 'Error updating account status',
      });
    }
  };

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
  }, [mutateDspChannels]);

  return (
    <div className={styles.dsp_container}>
      <div className={styles.dsp_cards}>
        {dspData?.content
          ?.filter((channel): channel is DspChannel => channel != null)
          .map(channel => {
            return (
              <IntegrationChannelCard
                key={channel.id}
                channel={channel}
                onCardClick={onEditClick}
                onToggleStatus={onToggleStatus}
                onConnect={handleOpenDrawer}
              />
            );
          })}
      </div>
      <CarterDrawer open={isDrawerVisible} onClose={handleCloseDrawer}>
        <IntegrateAdAccountDrawer
          channelCode={selectedChannelCode}
          onClose={handleCloseDrawer}
          onSuccess={handleIntegrationSuccess}
        />
      </CarterDrawer>
    </div>
  );
};

export default IntegratedChannels;
