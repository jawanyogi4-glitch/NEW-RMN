import { useMemo } from 'react';
import useSWR from 'swr';
import { SeatResponse } from 'types';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';

/** Seats come back per seat; collapse them to one entry per channel. */
const toUniqueChannels = (seats: Array<SeatResponse | null> = []): SeatResponse[] => {
  const channelMap = new Map<string, SeatResponse>();

  seats.forEach(seat => {
    if (seat?.channelCode && !channelMap.has(seat.channelCode)) {
      channelMap.set(seat.channelCode, {
        channelCode: seat.channelCode,
        channelName: seat.channelName,
        logoUrl: seat.logoUrl,
        seats: seat.seats,
      });
    }
  });

  return Array.from(channelMap.values());
};

export const useCohortChannels = () => {
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const { data, isLoading } = useSWR(
    'carter-seats-offsite-form',
    () => dspChannelsService.getSeats({ filters: {} }, { silent: true }),
    { revalidateOnFocus: false },
  );

  return {
    channels: useMemo(() => toUniqueChannels(data ?? []), [data]),
    isLoading,
  };
};
