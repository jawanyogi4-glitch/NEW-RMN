import { Typography, carterColors } from 'carter-dsl';
import { useMemo } from 'react';
import useSWR, { KeyedMutator } from 'swr';
import { useRouter } from 'next/router';
import { DspAccount, DspChannel, DspChannelType, GetDspChannelsQuery } from 'types';
import { Skeleton } from '@/lib/material-ui';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import ROUTES from '@/common/routes';
import IntegrationChannelCard from '../integration-channel-card/integration-channel-card.component';
import styles from './integration-channels.module.scss';

const CHANNEL_SKELETON_COUNT = 4;

interface IntegratedChannelsProps {
  channels: DspChannel[];
  mutateDspChannels: KeyedMutator<GetDspChannelsQuery['dspChannels'] | undefined>;
  showDsp?: boolean;
  showSocial?: boolean;
  showOnsite?: boolean;
  showDirectInventory?: boolean;
  lastSyncedAt?: Date;
  isChannelsLoading?: boolean;
}

const IntegratedChannels = ({
  channels,
  mutateDspChannels: _mutateDspChannels,
  showDsp = true,
  showSocial = true,
  showOnsite = true,
  showDirectInventory = true,
  lastSyncedAt,
  isChannelsLoading = false,
}: IntegratedChannelsProps) => {
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);
  const { push } = useRouter();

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

  const renderSkeletonSection = (title: string) => (
    <div className={styles.dsp_container}>
      <div className={styles.dsp_header_container}>
        <Typography variant="heading-display" color={carterColors['text-primary']}>
          {title}
        </Typography>
        <Skeleton variant="rounded" width={140} height={16} />
      </div>
      <div className={styles.dsp_cards}>
        {Array.from({ length: CHANNEL_SKELETON_COUNT }, (_, index) => `channel-skeleton-${index}`).map(key => (
          <Skeleton key={key} variant="rounded" height={280} className={styles.channel_skeleton} />
        ))}
      </div>
    </div>
  );

  const renderSection = (sectionChannels: DspChannel[], title: string) => {
    const seatCount = sectionChannels.reduce((sum, c) => sum + getChannelSeats(c.code).length, 0);
    return (
      <div className={styles.dsp_container}>
        <div className={styles.dsp_header_container}>
          <Typography variant="heading-display" color={carterColors['text-primary']}>
            {title}
          </Typography>
          <Typography variant="body-strong" color={carterColors['text-tertiary']}>
            {isSeatsLoading
              ? `${sectionChannels.length} partners | … seats`
              : `${sectionChannels.length} partners | ${seatCount} seats`}
          </Typography>
        </div>
        <div className={styles.dsp_cards}>
          {sectionChannels.length === 0 ? (
            <div className={styles.no_data}>
              <Typography variant="body-default" color={carterColors['text-tertiary']}>
                No channels available
              </Typography>
            </div>
          ) : (
            sectionChannels.map(channel => (
              <IntegrationChannelCard
                key={channel.id}
                channel={channel}
                onCardClick={onEditClick}
                seats={getChannelSeats(channel.code)}
                isSeatsLoading={isSeatsLoading}
                lastSyncedAt={lastSyncedAt}
              />
            ))
          )}
        </div>
      </div>
    );
  };

  if (isChannelsLoading) {
    return (
      <>
        {showSocial && renderSkeletonSection('Social Platforms')}
        {showDsp && renderSkeletonSection('Demand-Side Platforms')}
        {showOnsite && renderSkeletonSection('Onsite')}
        {showDirectInventory && renderSkeletonSection('Direct Inventory')}
      </>
    );
  }

  return (
    <>
      {showSocial && renderSection(channelsByType[DspChannelType.Social], 'Social Platforms')}
      {showDsp && renderSection(channelsByType[DspChannelType.Dsp], 'Demand-Side Platforms')}
      {showOnsite && renderSection(channelsByType[DspChannelType.Onsite], 'Onsite')}
      {showDirectInventory && renderSection(channelsByType[DspChannelType.DirectInventory], 'Direct Inventory')}
    </>
  );
};

export default IntegratedChannels;
