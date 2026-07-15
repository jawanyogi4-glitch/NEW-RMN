import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import {
  AdItemType,
  AdSizeFilters,
  ApplicableWalletsForCampaignQueryVariables,
  AudienceTargetKeyValues,
  AudienceTargetKeywordsQueryVariables,
  CampaignWalletFilters,
  Cohort,
  CohortsQueryVariables,
  PageTypeMappingsQueryVariables,
  SectionType,
  SlotType,
  StatusType,
  Wallet,
} from 'types';
import unionBy from 'lodash/unionBy';
import PageTypeService from '@/services/page-type/page-type.service';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import { SelectList } from '@/types/common';
import AudienceService from '@/services/audience/audience.service';
import WalletService from '@/services/wallet/wallet.service';

export const usePageTypesForAdItem = (configs: PageTypeMappingsQueryVariables) => {
  const pageTypeService = useMemo(() => new PageTypeService(), []);

  const {
    data: pageTypeData,
    isLoading,
    isValidating,
  } = useSWR(configs, payload =>
    payload.filters?.platformIds?.length ? pageTypeService.getPageTypeList(payload, { silent: true }) : undefined,
  );

  return { pageTypes: pageTypeData?.pageTypeMappingsWithDistinctNames ?? [], isLoading: isLoading || isValidating };
};

export const getCreativeSizeForAdItem = (value: AdItemType): Array<SelectList> => {
  if (value === AdItemType.NativeFixed) {
    return [{ label: 'Native Ad (Fluid-Fixed)', value }];
  }
  if (value === AdItemType.NativeDynamic) {
    return [{ label: 'Native Ad (Fluid-Dynamic)', value }];
  }
  if (value === AdItemType.Product) {
    return [{ label: 'Product Ad (Fluid Size)', value }];
  }
  if (value === AdItemType.Video) {
    return [{ label: 'Video Ad', value }];
  }
  return [];
};

export const useCreativeSizeForAdItem = (filters: AdSizeFilters, blockAPI: boolean = false) => {
  const shouldBlockAPI =
    !filters?.slotType ||
    !filters.pageType?.length ||
    !filters.platformIds?.length ||
    filters.slotType !== SlotType.Display ||
    blockAPI;

  const adSlotService = useMemo(() => new AdSlotService(), []);
  const [creativeSizeList, setCreativeSizeList] = useState<Array<SelectList>>([]);

  const { isLoading, isValidating } = useSWR(
    { key: 'creative-size', filters, shouldBlockAPI },
    payload =>
      !shouldBlockAPI
        ? adSlotService.getAdSlotSize(
            {
              page: 1,
              pageSize: 200,
              filters: payload.filters,
            },
            { silent: true },
          )
        : undefined,
    {
      onSuccess: response => {
        if (filters.slotType === SlotType.Display) {
          const sizes =
            response?.data?.adSlotsWithDistinctAdSizes.filter(Boolean).map(item => ({
              label: item,
              value: item,
            })) ?? [];
          setCreativeSizeList(sizes);
        } else {
          setCreativeSizeList(getCreativeSizeForAdItem(filters.slotType as any));
        }
      },
    },
  );

  return {
    creativeSizeList,
    isLoading: isLoading || isValidating,
  };
};

export const useKeywordsForAdItem = ({ key, enableFetch = true }: { key: string; enableFetch?: boolean }) => {
  const audienceService = useMemo(() => new AudienceService(), []);

  const [variables, setVariables] = useState<AudienceTargetKeywordsQueryVariables>({
    page: 1,
    pageSize: 20,
    filters: {},
  });

  const [list, setList] = useState<Array<string>>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key, variables, enableFetch, setList },
    payload =>
      payload.enableFetch
        ? audienceService.getKeywords(
            {
              ...payload.variables,
              filters: {
                keyword: payload.variables.filters?.keyword || undefined,
              },
            },
            { silent: true },
          )
        : undefined,
    {
      onSuccess: response => {
        const responseList =
          (response?.data?.audienceTargetKeywords.content.map(item => item?.keyword) as string[]) ?? [];
        setList(prev => (variables.page === 1 ? responseList : unionBy(prev, responseList)));
      },
    },
  );

  const handleSearch = (keyword?: string) => {
    setVariables(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        keyword,
      },
    }));
  };

  const handleScroll = () => {
    if (!isLoading && !isValidating) {
      if (Number(data?.data?.audienceTargetKeywords.totalCount) > list.length) {
        setVariables(prev => ({
          ...prev,
          page: Number(prev.page) + 1,
        }));
      }
    }
  };

  return {
    list,
    isLoading: isLoading || isValidating,
    handleSearch,
    handleScroll,
  };
};

export const useCohortForAdItem = ({
  advertiserId,
  enableFetch = true,
}: {
  advertiserId?: string;
  enableFetch?: boolean;
}) => {
  const audienceService = useMemo(() => new AudienceService(), []);
  const [cohortFilters, setCohortFilters] = useState<CohortsQueryVariables>({
    page: 1,
    pageSize: 20,
    filters: {
      isActive: true,
    },
  });

  const [cohortList, setCohortList] = useState<Array<Cohort>>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'cohort', filters: cohortFilters, advertiserId, enableFetch },
    payload =>
      payload.enableFetch
        ? audienceService.getCohorts(
            {
              ...payload.filters,
              filters: {
                ...payload.filters.filters,
                ...(payload.advertiserId && { advertiserIds: [payload?.advertiserId] }),
              },
            },
            { silent: true },
          )
        : undefined,
    {
      onSuccess: response => {
        const responseList = (response?.data?.cohorts.content as Cohort[]) ?? [];
        setCohortList(prev => (cohortFilters.page === 1 ? responseList : unionBy(prev, responseList, 'id')));
      },
    },
  );

  const handleSearch = (search?: string) => {
    setCohortFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleScroll = () => {
    if (!isLoading && !isValidating) {
      if (Number(data?.data?.cohorts.totalCount) > cohortList.length) {
        setCohortFilters(prev => ({
          ...prev,
          page: Number(prev.page) + 1,
        }));
      }
    }
  };

  return { list: cohortList, isLoading: isLoading || isValidating, handleSearch, handleScroll };
};

export const useKeyValuesForAdItem = ({ enableFetch = true }: { enableFetch?: boolean }) => {
  const audienceService = useMemo(() => new AudienceService(), []);
  const [activePage, setActivePage] = useState(1);
  const [searchText, setSearchText] = useState<string>();
  const [keyValuesList, setKeyValuesList] = useState<
    Array<{ label: string; value: string; item: AudienceTargetKeyValues }>
  >([]);

  const { data, isLoading } = useSWR(
    enableFetch
      ? {
          key: 'adItemKeyValues',
          page: activePage,
          search: searchText,
        }
      : null,
    payload =>
      audienceService.getKeyValues(
        {
          page: payload.page,
          pageSize: 20,
          filters: {
            status: StatusType.Active,
            ...(payload.search ? { search: payload.search } : {}),
          },
          sort: '+name',
        },
        { silent: true },
      ),
  );

  useEffect(() => {
    const content = data?.data?.audienceTargetKeyValues?.content as AudienceTargetKeyValues[] | undefined;
    if (!content) {
      return;
    }

    if (!content.length) {
      if (activePage === 1) {
        setKeyValuesList([]);
      }
      return;
    }

    const options = content.map(item => ({
      label: item.name,
      value: item.name,
      item,
    }));
    setKeyValuesList(prev => (activePage === 1 ? options : unionBy(prev, options, 'value')));
  }, [data, activePage]);

  const totalCount = Number(data?.data?.audienceTargetKeyValues.totalCount);
  const hasMoreData = totalCount > keyValuesList.length;

  const handleSearch = (search?: string) => {
    if (searchText !== search) {
      setKeyValuesList([]);
      setActivePage(1);
      setSearchText(search);
    }
  };

  const handleScroll = () => {
    if (!isLoading && keyValuesList.length < totalCount) {
      setActivePage(prev => prev + 1);
    }
  };

  return {
    isLoading: isLoading && keyValuesList.length === 0,
    list: keyValuesList,
    handleSearch,
    handleScroll,
    hasMoreData,
  };
};

export const useApplicableWalletFormCampaign = (configs: { options: CampaignWalletFilters; enableFetch?: boolean }) => {
  const { options, enableFetch = true } = configs;
  const walletService = useMemo(() => new WalletService(), []);

  const [walletFilters, setWalletFilters] = useState<ApplicableWalletsForCampaignQueryVariables>({
    page: 1,
    pageSize: 20,
    filters: {
      advertiserId: '',
    },
  });

  const [walletList, setWalletList] = useState<Wallet[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'walletList', walletFilters, options, setWalletList, enableFetch },
    payload =>
      payload.options?.advertiserId && payload.enableFetch
        ? walletService.applicableWalletsForCampaign(
            {
              ...payload.walletFilters,
              filters: {
                ...payload.walletFilters.filters,
                ...options,
              },
            },
            { silent: true },
          )
        : undefined,
    {
      onSuccess: response => {
        const list = (response?.data?.applicableWalletsForCampaign?.content as Wallet[]) ?? [];
        setWalletList(prev => (walletFilters.page === 1 ? list : unionBy(prev, list, 'id')));
      },
    },
  );

  const handleSearch = (search?: string) => {
    setWalletList([]);
    setWalletFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search: search || '',
      },
    }));
  };

  const handleScroll = () => {
    const totalRecords = Number(data?.data?.applicableWalletsForCampaign?.totalCount);
    const currentRecords = walletList?.length;
    if (currentRecords < totalRecords) {
      setWalletFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    walletList,
    isLoading: isLoading || isValidating,
    handleSearch,
    handleScroll,
  };
};

export const useSharedWalletsForCampaign = (configs: { walletId?: string; enableFetch?: boolean }) => {
  const { walletId, enableFetch = true } = configs;
  const walletService = useMemo(() => new WalletService(), []);

  const [sharedWalletFilters, setSharedWalletFilters] = useState({
    page: 1,
    pageSize: 20,
    filters: {},
  });

  const [sharedWalletList, setSharedWalletList] = useState<any[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'sharedWalletList', sharedWalletFilters, walletId, enableFetch, setSharedWalletList },
    payload =>
      payload.walletId && payload.enableFetch
        ? walletService.getSharedWallets(
            {
              ...payload.sharedWalletFilters,
              filters: {
                ...payload.sharedWalletFilters.filters,
                walletId: payload.walletId,
                status: StatusType.Active,
                section: SectionType.Wallet,
              },
            },
            { silent: true },
          )
        : undefined,
    {
      onSuccess: response => {
        const list = (response?.sharedWallets?.content as any[]) ?? [];
        setSharedWalletList(prev => (sharedWalletFilters.page === 1 ? list : unionBy(prev, list, 'id')));
      },
    },
  );

  const handleSearch = (search?: string) => {
    setSharedWalletList([]);
    setSharedWalletFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search: search || '',
      },
    }));
  };

  const handleScroll = () => {
    const totalRecords = Number(data?.sharedWallets?.totalCount);
    const currentRecords = sharedWalletList?.length;
    if (currentRecords < totalRecords) {
      setSharedWalletFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    sharedWalletList,
    isLoading: isLoading || isValidating,
    handleSearch,
    handleScroll,
  };
};

export const PreventNegative = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (['-', 'e', 'E'].includes(e.key)) {
    e.preventDefault();
  }
};
