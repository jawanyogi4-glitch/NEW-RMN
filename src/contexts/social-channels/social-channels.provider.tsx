import React, { PropsWithChildren, useMemo } from 'react';
import useSWR, { KeyedMutator } from 'swr';
import { DspAccount, GetAllAdAccountsQuery, GetSeatsQuery, SeatResponse, StatusType } from 'types';
import { ApolloQueryResult } from '@apollo/client';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';

type TSocialChannelsContext = {
  isLoading: boolean;
  channels: Array<DspAccount>;
  activeChannels: Array<DspAccount>;
  seats: Array<SeatResponse>;
  activeSeats: Array<SeatResponse>;
  refetchChannels: KeyedMutator<ApolloQueryResult<GetAllAdAccountsQuery> | undefined>;
  refetchSeats: KeyedMutator<GetSeatsQuery['seats'] | undefined>;
};

export const SocialChannelContext = React.createContext<TSocialChannelsContext>({
  isLoading: false,
  channels: [],
  activeChannels: [],
  seats: [],
  activeSeats: [],
  refetchChannels: async () => undefined,
  refetchSeats: async () => undefined,
});

const SocialChannelProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const {
    isLoading: isLoadingChannels,
    data: adAccounts,
    mutate: refetchChannels,
  } = useSWR(
    { key: 'social-ad-accounts-provider' },
    () =>
      dspChannelsService.getAllAdAccounts(
        {},
        {
          silent: true,
        },
      ),
    { revalidateOnFocus: false },
  );

  const {
    isLoading: isLoadingSeats,
    data: seatsData,
    mutate: refetchSeats,
  } = useSWR(
    { key: 'social-seats-provider' },
    () =>
      dspChannelsService.getSeats(
        { filters: {} },
        {
          silent: true,
        },
      ),
    { revalidateOnFocus: false },
  );

  const contextValue: TSocialChannelsContext = useMemo(
    () => ({
      isLoading: isLoadingChannels || isLoadingSeats,
      channels: adAccounts?.data?.adAccounts ?? [],
      activeChannels: adAccounts?.data?.adAccounts?.filter(item => item.status === StatusType.Active) ?? [],
      seats: (seatsData ?? []).filter((seat): seat is SeatResponse => seat != null),
      activeSeats:
        (seatsData ?? []).filter((seat): seat is SeatResponse => seat != null && seat.channelCode != null) ?? [],
      refetchChannels,
      refetchSeats,
    }),
    [adAccounts, seatsData, isLoadingChannels, isLoadingSeats, refetchChannels, refetchSeats],
  );

  return <SocialChannelContext.Provider value={contextValue}>{children}</SocialChannelContext.Provider>;
};

export default SocialChannelProvider;
