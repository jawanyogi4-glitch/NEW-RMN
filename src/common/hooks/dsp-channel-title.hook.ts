import { useMemo } from 'react';
import useSWR from 'swr';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { BASE_PAGINATION } from '@/common/helpers';
import { toTitleCase } from '@/common/utils';

const dspChannelsService = new DSPChannelsService();

function useDSPChannelsContent() {
  const { data } = useSWR(
    { key: 'dsp-channels' },
    () => dspChannelsService.getDSPChannels({ ...BASE_PAGINATION }, { silent: true }),
    { revalidateOnFocus: false },
  );
  return data?.content;
}

export function useDSPChannelTitle(filteringDSPChannelCode: string | undefined): string | undefined {
  const content = useDSPChannelsContent();
  return useMemo(() => {
    if (!filteringDSPChannelCode || !content) return undefined;
    return content.find(ch => ch?.code === filteringDSPChannelCode)?.name ?? undefined;
  }, [filteringDSPChannelCode, content]);
}

export function useDSPChannelTitleResolver(): (code: string) => string {
  const content = useDSPChannelsContent();
  return useMemo(() => {
    const map = new Map(content?.filter(Boolean).map(ch => [ch!.code, ch!.name]) ?? []);
    return (code: string) => map.get(code) ?? toTitleCase(code.replace(/_/g, ' '));
  }, [content]);
}
