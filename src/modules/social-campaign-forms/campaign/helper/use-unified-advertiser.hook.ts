import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import unionBy from 'lodash/unionBy';
import useSWR from 'swr';
import { Advertiser, AdvertisersForDspAccountsQueryVariables } from 'types';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { AdvertiserDropDownItem } from '@/types/advertiser';
import { SelectOption } from '@/types/common';

const useUnifiedAdvertiser = (options: Partial<AdvertisersForDspAccountsQueryVariables>) => {
  const { page = 1, pageSize = 100, ...rest } = options;
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const { data } = useSWR({ key: 'unifiedAdvertiserList', ...options }, () =>
    advertiserService.getAdvertisersForDspAccounts({
      page,
      pageSize,
      ...rest,
    }),
  );
  const unifiedAdvertiserList = useMemo<SelectOption<Advertiser>[]>(() => {
    return (
      data?.data?.advertisersForDspAccounts?.content?.map(item => ({
        label: item?.name,
        value: item?.id,
        item,
      })) || []
    );
  }, [data]);
  return unifiedAdvertiserList;
};

export const useUnifiedAdvertiserForDropdown = (
  options: Partial<AdvertisersForDspAccountsQueryVariables> = {},
  loadData: boolean = true,
) => {
  const [activePage, setActivePage] = useState<number>(1);
  const [searchText, setSearchText] = useState<string>();
  const { query } = useRouter();
  const advertiserId = query?.advertiserId as string;
  const advertiserName = query?.advertiserName as string;
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const [unifiedAdvertiserList, setUnifiedAdvertiserList] = useState<AdvertiserDropDownItem[]>([]);

  const { data, isLoading } = useSWR(
    loadData
      ? {
          key: 'unifiedAdvertiserList',
          page: activePage,
          name: searchText,
          filters: { ...(options?.filters ?? {}) },
          sort: options?.sort,
        }
      : null,
    payload =>
      advertiserService.getAdvertisersForDspAccounts(
        {
          page: payload.page,
          pageSize: 20,
          filters: {
            name: payload.name,
            ...payload.filters,
          },
          sort: payload.sort ?? '+name',
        },
        { silent: true },
      ),
  );

  const handleSearch = (text?: string) => {
    if (searchText !== text) {
      setUnifiedAdvertiserList([]);
      setActivePage(1);
      setSearchText(text);
    }
  };

  const handleScroll = () => {
    const totalRecords = Number(data?.data?.advertisersForDspAccounts?.totalCount);
    const currentRecords = unifiedAdvertiserList?.length;
    if (currentRecords < totalRecords) {
      setActivePage(prev => prev + 1);
    }
  };

  const handleFormScroll = (scroll: EventTarget & HTMLUListElement) => {
    const { scrollTop, clientHeight, scrollHeight } = scroll;
    const currPosition = Math.floor(scrollHeight - scrollTop);
    if (currPosition - clientHeight <= 1) {
      const totalRecords = Number(data?.data?.advertisersForDspAccounts?.totalCount);
      const currentRecords = unifiedAdvertiserList?.length;
      if (currentRecords < totalRecords) {
        setActivePage(prev => prev + 1);
      }
    }
  };

  useEffect(() => {
    if (data?.data?.advertisersForDspAccounts?.content?.length) {
      const advList: AdvertiserDropDownItem[] = data?.data?.advertisersForDspAccounts?.content?.map(item => ({
        label: item?.name as string,
        value: item?.id,
      }));
      if (advertiserId && advertiserName && advList.some(item => item.value !== advertiserId)) {
        advList.push({
          label: advertiserName,
          value: advertiserId,
        });
      }
      setUnifiedAdvertiserList(prev => (activePage === 1 ? advList : unionBy(prev, advList, 'value')));
    }
  }, [data, advertiserId, advertiserName]);

  return {
    unifiedAdvertiserList,
    isLoading,
    totalCount: Number(data?.data?.advertisersForDspAccounts?.totalCount),
    handleSearch,
    handleScroll,
    handleFormScroll,
  };
};

export default useUnifiedAdvertiser;
