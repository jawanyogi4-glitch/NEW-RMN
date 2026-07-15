import { carterColors, CarterDrawer, NoDataPlaceholder, Typography } from 'shyftlabs-dsl';
import { useMemo, useCallback, useState } from 'react';
import useSWR, { KeyedMutator } from 'swr';
import { useRouter } from 'next/router';
import { DspAccount, DspChannel, DspChannelType, GetDspChannelsQuery } from 'types';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import IntegrateAdAccountDrawer from '@/modules/integrate-ad-account/container/integrate-ad-account-drawer.container';
import ROUTES from '@/common/routes';
import styles from '../styles/social-integrations.module.scss';
import IntegrationChannelCard from './integration-channel-card/integration-channel-card.component';

interface IntegratedChannelsProps {
  channels: DspChannel[];
  mutateDspChannels: KeyedMutator<GetDspChannelsQuery['dspChannels'] | undefined>;
  showDsp?: boolean;
  showSocial?: boolean;
  showOnsite?: boolean;
  showDirectInventory?: boolean;
}

const IntegratedChannels = ({
  channels,
  mutateDspChannels,
  showDsp = true,
  showSocial = true,
  showOnsite = true,
  showDirectInventory = true,
}: IntegratedChannelsProps) => {
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);
  const { push } = useRouter();
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
  const [selectedChannelCode, setSelectedChannelCode] = useState<string>('');

  const { data: seatsData, isLoading: isSeatsLoading } = useSWR({ key: 'seats' }, () =>
    dspChannelsService.getAllCarterSeats({}, { silent: true }),
  );

  const getChannelSeats = (channelCode: string): DspAccount[] =>
    seatsData?.filter(account => account.channelCode === channelCode) ?? [];

  const channelsByType = useMemo(
    () =>
      channels.reduce<Record<DspChannelType, DspChannel[]>>(
        (groups, channel) => {
          if (groups[channel.type]) {
            groups[channel.type].push(channel);
          }
          return groups;
        },
        {
          [DspChannelType.Dsp]: [] as DspChannel[],
          [DspChannelType.Social]: [] as DspChannel[],
          [DspChannelType.Onsite]: [] as DspChannel[],
          [DspChannelType.DirectInventory]: [] as DspChannel[],
        },
      ),
    [channels],
  );

  const onEditClick = (channel: DspChannel) => {
    if (channel.code) {
      push({ pathname: `${ROUTES.OFFSITE_INTEGRATIONS}/${channel.code}` });
    }
  };

  // will need later

  // const onToggleStatus = async (channel: string, status: StatusType) => {
  //   try {
  //     const response = await dspChannelsService.updateAccountStatus({ channel, status });
  //     if (response?.data?.updateAdAccountStatus) {
  //       mutateDspChannels();
  //       showAlert({
  //         variant: AlertVariant.SUCCESS,
  //         title: `${status === StatusType.Active ? 'Channel resumed successfully' : 'Channel paused successfully'}`,
  //       });
  //     }
  //   } catch (error) {
  //     showAlert({
  //       variant: 'danger',
  //       title: error instanceof Error ? error.message : 'Error updating account status',
  //     });
  //   }
  // };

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

  const renderSection = (channels: DspChannel[], title: string) => {
    const seatCount = channels.reduce((sum, c) => sum + getChannelSeats(c.code).length, 0);
    return (
      <div className={styles.dsp_container}>
        <div className={styles.dsp_header_container}>
          <Typography variant="h2-semibold" color={carterColors['text-900']}>
            {title}
          </Typography>
          <div className={styles.header_info_container}>
            <div className={styles.header_partner_container}>
              <Typography variant="body-bold" color={carterColors['brand-500']}>
                {channels.length}
              </Typography>
              <Typography variant="body-regular" color={carterColors['text-600']}>
                partners
              </Typography>
            </div>
            <div className={styles.dot} />
            <div className={styles.header_seats_container}>
              <Typography variant="body-bold" color={carterColors['text-800']}>
                {seatCount}
              </Typography>
              <Typography variant="body-regular" color={carterColors['text-600']}>
                seats
              </Typography>
            </div>
          </div>
        </div>
        <div className={styles.dsp_cards}>
          {channels.length === 0 ? (
            <div className={styles.no_data}>
              <NoDataPlaceholder description="No channels available" />
            </div>
          ) : (
            channels.map(channel => (
              <IntegrationChannelCard
                key={channel.id}
                channel={channel}
                onCardClick={onEditClick}
                onConnect={handleOpenDrawer}
                seats={getChannelSeats(channel.code)}
                isSeatsLoading={isSeatsLoading}
              />
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {showSocial && renderSection(channelsByType[DspChannelType.Social], 'Social Platforms')}
      {showDsp && renderSection(channelsByType[DspChannelType.Dsp], 'Demand-Side Platforms (DSP)')}
      {showOnsite && renderSection(channelsByType[DspChannelType.Onsite], 'Onsite Platforms')}
      {showDirectInventory &&
        renderSection(channelsByType[DspChannelType.DirectInventory], 'Direct Inventory')}
      <CarterDrawer open={isDrawerVisible} onClose={handleCloseDrawer}>
        <IntegrateAdAccountDrawer
          channelCode={selectedChannelCode}
          onClose={handleCloseDrawer}
          onSuccess={handleIntegrationSuccess}
        />
      </CarterDrawer>
    </>
  );
};

export default IntegratedChannels;
