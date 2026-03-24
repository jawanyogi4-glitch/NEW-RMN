import { useMemo, useRef, useState } from 'react';
import unionBy from 'lodash/unionBy';
import useSWR from 'swr';
import {
  AdItem,
  AdItemFilters,
  AdItemsQueryVariables,
  CopyAdItemAdvanceInput,
  Creative,
  CreativeFilters,
  CreativesQueryVariables,
  Maybe,
} from 'types';
import AdItemService from '@/services/ad-item/ad-item.service';
import CreativeService from '@/services/creative/creative.service';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';

interface IUseAdItemList {
  campaignId?: string;
}

export const useAdItemListForDuplicateCampaign = (props: IUseAdItemList) => {
  const { campaignId } = props;
  const adItemService = useMemo(() => new AdItemService(), []);
  const totalAdItemCount = useRef<number>();

  const [adItemFilters, setAdItemFilters] = useState<AdItemsQueryVariables>({
    page: 1,
    pageSize: 20,
    filters: {},
  });

  const [adItemList, setAdItemList] = useState<Maybe<AdItem>[]>([]);

  const { isLoading, isValidating, data } = useSWR(
    { options: adItemFilters, campaignId },
    payload => {
      if (payload.campaignId) {
        const finalPayload = {
          ...payload.options,
          filters: {
            ...payload.options.filters,
            campaignIds: [payload.campaignId as string],
          },
        };
        return adItemService.getAdItems(finalPayload, { silent: true });
      }
      return undefined;
    },
    {
      onSuccess: res => {
        totalAdItemCount.current = Number(res?.data?.adItems?.totalCount);
        setAdItemList(prev => unionBy(prev, res?.data?.adItems.content ?? [], 'id'));
      },
    },
  );

  const handleScroll = () => {
    if (!isLoading && !isValidating) {
      if (Number(data?.data?.adItems.totalCount) > adItemList.length) {
        setAdItemFilters(prev => ({
          ...prev,
          page: Number(prev.page) + 1,
        }));
      }
    }
  };

  const handleFilterChange = (filters: AdItemFilters) => {
    setAdItemList([]);
    setAdItemFilters(prev => ({
      ...prev,
      filters: {
        ...prev.filters,
        ...filters,
      },
      page: 1,
    }));
  };

  const handleSearch = (search?: string) => {
    setAdItemList([]);
    setAdItemFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const fetchAllAdItems = async () => {
    try {
      if (adItemList.length < Number(totalAdItemCount.current)) {
        const response = await adItemService.getAdItems({
          ...adItemFilters,
          page: 1,
          pageSize: data?.data?.adItems.totalCount || totalAdItemCount.current,
          filters: {
            ...adItemFilters.filters,
            campaignIds: [campaignId as string],
          },
        });
        return response.data?.adItems.content ?? [];
      }
      return adItemList;
    } catch (error) {
      logger.error(error);
      return [];
    }
  };

  return {
    isLoading: isLoading || isValidating,
    totalCount: data?.data?.adItems.totalCount || totalAdItemCount.current,
    list: adItemList,
    fetchAllAdItems,
    handleScroll,
    handleSearch,
    handleFilterChange,
  };
};

export const useCreativeListForDuplicateCampaign = () => {
  const creativeService = useMemo(() => new CreativeService(), []);

  const [creativeFilters, setCreativeFilters] = useState<CreativesQueryVariables>({
    page: 1,
    pageSize: 20,
    filters: {},
  });

  const [creativeList, setCreativeList] = useState<Maybe<Creative>[]>([]);

  const { isLoading, isValidating, data } = useSWR(
    { ...creativeFilters },
    payload =>
      payload.filters.adItemIds?.length ? creativeService.getCreatives(payload, { silent: true }) : undefined,
    {
      onSuccess: res => {
        if (creativeFilters.page === 1) {
          setCreativeList(res?.content ?? []);
        } else {
          setCreativeList(prev => unionBy(prev, res?.content ?? [], 'id'));
        }
      },
    },
  );

  const handleScroll = () => {
    if (!isLoading && !isValidating) {
      if (Number(data?.totalCount) > creativeList.length) {
        setCreativeFilters(prev => ({
          ...prev,
          page: Number(prev.page) + 1,
        }));
      }
    }
  };

  const handleFilterChange = (filters: CreativeFilters) => {
    setCreativeList([]);
    setCreativeFilters(prev => ({
      ...prev,
      filters: {
        ...prev.filters,
        ...filters,
      },
      page: 1,
    }));
  };

  const handleSearch = (search?: string) => {
    setCreativeList([]);
    setCreativeFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const fetchAllCreatives = async () => {
    try {
      if (creativeList.length < Number(data?.totalCount)) {
        const response = await creativeService.getCreatives({
          ...creativeFilters,
          page: 1,
          pageSize: data?.totalCount,
          filters: {
            ...creativeFilters.filters,
          },
        });
        return response.content ?? [];
      }
      return creativeList;
    } catch (error) {
      logger.error(error);
      return [];
    }
  };

  return {
    isLoading: isLoading || isValidating,
    totalCount: data?.totalCount,
    list: creativeList,
    handleScroll,
    handleSearch,
    handleFilterChange,
    fetchAllCreatives,
  };
};

type TSelectAllForDuplicateCampaign = {
  counts?: Record<'adItem' | 'creative', number>;
  campaignId: string;
  checkedItems: CopyAdItemAdvanceInput[];
};

export const useSelectAllForDuplicateCampaign = (options: TSelectAllForDuplicateCampaign) => {
  const { counts, checkedItems = [], campaignId } = options;
  const totalCount = Number(counts?.adItem) + Number(counts?.creative);
  const { timeZone } = useAccount();
  const selected = checkedItems.reduce((acc, curr) => (acc += Number(curr.creatives?.length) + 1), 0);

  const adItemService = useMemo(() => new AdItemService(), []);
  const creativeService = useMemo(() => new CreativeService(), []);

  const label = useMemo(() => {
    const selectedAdItems = checkedItems.length;
    const selectedCreatives = selected - selectedAdItems;
    if (selectedAdItems > 0) {
      if (selectedCreatives > 0) {
        return `${selectedAdItems} Ad Item(s) and ${selectedCreatives} Creative(s) Selected`;
      }
      return `${selectedAdItems} Ad Item(s) Selected`;
    }
    if (selectedCreatives > 0) {
      return `${selectedCreatives} Creative(s) Selected`;
    }
    return 'Select All Ad Item and Creatives';
  }, [selected, checkedItems]);

  const handleFetchAllData = async () => {
    try {
      const adItemList = await adItemService.getAdItems({
        page: 1,
        pageSize: counts?.adItem,
        filters: {
          campaignIds: [campaignId],
        },
      });

      let creativeList: { content: Maybe<Creative>[] } = { content: [] };
      if (counts?.creative && counts.creative > 0) {
        creativeList = await creativeService.getCreatives({
          page: 1,
          pageSize: counts?.creative,
          filters: {
            campaignIds: [campaignId],
          },
        });
      }

      const fetchedItems: Array<CopyAdItemAdvanceInput> =
        adItemList.data?.adItems.content.map(item => ({
          id: item?.id as string,
          name: getDuplicateNameWithSuffix(item?.name),
          startDate: item?.startDate,
          endDate: DateUtils.isEOD(item?.endDate, timeZone)
            ? item?.endDate
            : DateTimeParser.utc(item?.endDate).add(1, 'second'),
          creatives:
            creativeList.content
              ?.filter(creative => creative?.adItemId === item?.id)
              .map(creative => ({
                id: creative?.id as string,
                name: getDuplicateNameWithSuffix(creative?.name),
              })) ?? [],
        })) ?? [];

      return fetchedItems;
    } catch (error: any) {
      showAlert({ title: error?.message || 'Something went wrong !', variant: 'danger' });
      return [];
    }
  };

  return {
    label,
    selected,
    checked: selected > 0 && selected === totalCount,
    indeterminate: selected > 0 && selected !== totalCount,
    disabled: !totalCount,
    found: totalCount,
    handleFetchAllData,
  };
};

export const getDuplicateNameWithSuffix = (name?: Maybe<string>): string => {
  return `${name || ''}_copy`;
};
