import React, { PropsWithChildren, createContext, useMemo } from 'react';
import useSWR from 'swr';
import { DspChannel } from 'types';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { BASE_PAGINATION } from '@/common/helpers';

type TDSPChannelsCatalogContext = {
  channels: DspChannel[];
};

export const DSPChannelsCatalogContext = createContext<TDSPChannelsCatalogContext>({ channels: [] });

const dspChannelsService = new DSPChannelsService();

const DSPChannelsCatalogProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const { data } = useSWR(
    { key: 'dsp-channels' },
    () => dspChannelsService.getDSPChannels({ ...BASE_PAGINATION }, { silent: true }),
    { revalidateOnFocus: false },
  );

  const value = useMemo<TDSPChannelsCatalogContext>(
    () => ({ channels: (data?.content?.filter(Boolean) as DspChannel[]) ?? [] }),
    [data],
  );

  return <DSPChannelsCatalogContext.Provider value={value}>{children}</DSPChannelsCatalogContext.Provider>;
};

export default DSPChannelsCatalogProvider;
