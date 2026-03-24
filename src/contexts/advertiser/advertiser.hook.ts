import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import unionBy from 'lodash/unionBy';
import useSWR from 'swr';
import { Advertiser, AdvertisersQueryVariables } from 'types';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { AdvertiserDropDownItem } from '@/types/advertiser';
import { SelectOption } from '@/types/common';

const useAdvertiser = (options: Partial<AdvertisersQueryVariables>) => {
  const { page = 1, pageSize = 100, ...rest } = options;
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const { data } = useSWR({ key: 'advertiserList', ...options }, () =>
    advertiserService.getAllAdvertisers({
      page,
      pageSize,
      ...rest,
    }),
  );
  const advertiserList = useMemo<SelectOption<Advertiser>[]>(() => {
    return (
      data?.data?.advertisers?.content?.map(item => ({
        label: item?.name,
        value: item?.id,
        item,
      })) || []
    );
  }, [data]);
  return advertiserList;
};

export const useAdvertiserForDropdown = (options: AdvertisersQueryVariables = {}, loadData: boolean = true) => {
  const [activePage, setActivePage] = useState<number>(1);
  const [searchText, setSearchText] = useState<string>();
  const { query } = useRouter();
  const advertiserId = query?.advertiserId as string;
  const advertiserName = query?.advertiserName as string;
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const [advertiserList, setAdvertiserList] = useState<AdvertiserDropDownItem[]>([]);

  const { data, isLoading } = useSWR(
    loadData
      ? {
          key: 'advertiserList',
          page: activePage,
          name: searchText,
          filters: { ...(options?.filters ?? {}) },
          sort: options?.sort,
        }
      : null,
    payload =>
      advertiserService.getAllAdvertisers(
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
      setAdvertiserList([]);
      setActivePage(1);
      setSearchText(text);
    }
  };

  const handleScroll = () => {
    const totalRecords = Number(data?.data?.advertisers?.totalCount);
    const currentRecords = advertiserList?.length;
    if (currentRecords < totalRecords) {
      setActivePage(prev => prev + 1);
    }
  };

  const handleFormScroll = (scroll: EventTarget & HTMLUListElement) => {
    const { scrollTop, clientHeight, scrollHeight } = scroll;
    const currPosition = Math.floor(scrollHeight - scrollTop);
    if (currPosition - clientHeight <= 1) {
      const totalRecords = Number(data?.data?.advertisers?.totalCount);
      const currentRecords = advertiserList?.length;
      if (currentRecords < totalRecords) {
        setActivePage(prev => prev + 1);
      }
    }
  };

  useEffect(() => {
    if (data?.data?.advertisers?.content?.length) {
      const advList: AdvertiserDropDownItem[] = data?.data?.advertisers?.content?.map(item => ({
        label: item?.name as string,
        value: item?.id,
      }));

      // Only add advertiser from query params if it's not already in the list
      if (advertiserId && advertiserName && !advList.some(item => item.value === advertiserId)) {
        advList.push({
          label: advertiserName,
          value: advertiserId,
        });
      }
      setAdvertiserList(prev => (activePage === 1 ? advList : unionBy(prev, advList, 'value')));
    }
  }, [data, advertiserId, advertiserName]);

  return {
    advertiserList,
    isLoading,
    totalCount: Number(data?.data.advertisers.totalCount),
    handleSearch,
    handleScroll,
    handleFormScroll,
  };
};

export default useAdvertiser;
