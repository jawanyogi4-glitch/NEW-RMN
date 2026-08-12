import { useMemo, useState } from 'react';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import type { SelectOption } from 'carter-dsl';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

const MAX_RESULTS = 10;

type YoutubeSearchResponse = {
  nextPageToken?: string | null;
  content?: Array<Record<string, unknown> | null> | null;
};

/**
 * Backend paginates by re-sending the previous `nextPageToken` as the `query`
 * argument itself (there is no separate pagination input), so `pageToken`
 * temporarily overrides `searchText` as the value sent to the API.
 */
function useYoutubeSearch(
  key: string,
  search: (variables: { maxResults: number; query: string }) => Promise<YoutubeSearchResponse | undefined>,
  mapItem: (item: Record<string, unknown>) => SelectOption,
  enabled: boolean,
) {
  const [searchText, setSearchText] = useState('');
  const [pageToken, setPageToken] = useState<string | undefined>(undefined);
  const [options, setOptions] = useState<SelectOption[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);

  const { isLoading } = useSWR(
    enabled ? { key, searchText, pageToken } : null,
    payload => search({ maxResults: MAX_RESULTS, query: payload.pageToken ?? payload.searchText }),
    {
      revalidateOnFocus: false,
      onSuccess: res => {
        const mapped = (res?.content ?? [])
          .filter((item): item is Record<string, unknown> => Boolean(item))
          .map(mapItem);
        setOptions(prev => (pageToken ? unionBy(prev, mapped, 'value') : mapped));
        setNextPageToken(res?.nextPageToken || undefined);
      },
    },
  );

  const handleSearch = (text: string) => {
    setPageToken(undefined);
    setSearchText(text);
  };

  const handleLoadMore = () => {
    if (!isLoading && nextPageToken) {
      setPageToken(nextPageToken);
    }
  };

  return {
    options,
    isLoading,
    hasNextPage: Boolean(nextPageToken),
    handleSearch,
    handleLoadMore,
  };
}

export const useYoutubeChannelSearch = (enabled: boolean = true) => {
  const service = useMemo(() => new UnifiedCampaignService(), []);
  return useYoutubeSearch(
    'youtube-channel-search',
    variables => service.searchYoutubeChannels(variables, { silent: true }),
    item => ({
      // `channelSpecificDetails.youtubeChannelLinks` stores links, not ids, so the selected value must be the link.
      value: (item.channelLink as string) || '',
      label: (item.title as string) || (item.channelLink as string) || '',
    }),
    enabled,
  );
};

export const useYoutubeVideoSearch = (enabled: boolean = true) => {
  const service = useMemo(() => new UnifiedCampaignService(), []);
  return useYoutubeSearch(
    'youtube-video-search',
    variables => service.searchYoutubeVideos(variables, { silent: true }),
    item => ({
      // `channelSpecificDetails.youtubeVideoLinks` stores links, not ids, so the selected value must be the link.
      value: (item.videoLink as string) || '',
      label: (item.title as string) || (item.videoLink as string) || '',
    }),
    enabled,
  );
};
