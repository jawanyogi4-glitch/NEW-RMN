import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import isEqual from 'lodash/isEqual';
import unionBy from 'lodash/unionBy';
import useSWR from 'swr';
import { EntityType, PlatformSearchResult, PlatformSearchResultByTextQueryVariables } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import useAccount from '@/contexts/account/account-data.hook';
import ROUTES from '@/common/routes';
import { toTitleCase } from '@/common/helpers';
import StorageService from '@/services/storage/storage.service';
import SearchService from '@/services/search/search.service';

const DEFAULT_RECENT_SEARCH = '{}';

const useGlobalSearchPanel = ({ searchText = '', onClose }: { searchText?: string; onClose?: () => void }) => {
  const router = useRouter();
  const { permission, isPublisher, isAdvertiser } = useUser();
  const { account } = useAccount();
  const accountId = account?.id as string;
  const searchService = useMemo(() => new SearchService(), []);
  const storageService = useMemo(() => new StorageService(), []);
  const [recentItems, setRecentItems] = useState<PlatformSearchResult[]>([]);
  const [searchResults, setSearchResults] = useState<PlatformSearchResult[]>([]);

  const [filters, setFilters] = useState<PlatformSearchResultByTextQueryVariables>({
    page: 1,
    text: '',
    pageSize: 10,
  });

  const totalCount = useRef<number>(0);

  const searchEntities = useMemo(() => {
    const options: Array<EntityType | 'all'> = [];
    options.push('all');
    if (
      (isPublisher && !permission?.ALL_PUBLISHER_CAMPAIGNS.noAccess) ||
      (isAdvertiser && !permission?.ALL_ADVERTISER_CAMPAIGNS.noAccess)
    ) {
      options.push(EntityType.Campaign, EntityType.AdItem, EntityType.Creative);
    }
    if (!permission?.AD_INVENTORY_PLACEMENTS.noAccess) {
      options.push(EntityType.AdUnit, EntityType.Placement);
    }
    return options;
  }, [permission, isPublisher, isAdvertiser]);

  const { isLoading } = useSWR(
    filters.text ? { key: 'global-search', filters } : null,
    payload => searchService.getSearchResults(payload.filters, { silent: true }),
    {
      onSuccess: response => {
        const baseList = (response?.platformSearchResultByText.content as PlatformSearchResult[]) ?? [];
        totalCount.current = Number(response?.platformSearchResultByText.totalCount);
        if (filters.page === 1) {
          setSearchResults(baseList);
        } else {
          setSearchResults(prev => unionBy(prev, baseList, 'fieldId'));
        }
      },
    },
  );

  const loadRecentItems = useCallback(() => {
    const result: PlatformSearchResult[] =
      JSON.parse(storageService.getStorage('SEARCH_ITEMS', DEFAULT_RECENT_SEARCH))?.[accountId] ?? [];
    setRecentItems(result);
  }, [accountId, storageService]);

  useEffect(() => {
    loadRecentItems();
  }, [loadRecentItems]);

  useEffect(() => {
    setFilters(prev => {
      if (prev.text === searchText) {
        return prev;
      }

      return { ...prev, text: searchText, page: 1 };
    });
  }, [searchText]);

  const handleItemClick = useCallback(
    (result: PlatformSearchResult) => {
      onClose?.();

      const isAlreadyAdded = recentItems.some(item => isEqual(result, item));
      if (!isAlreadyAdded) {
        const searchItemsObj = JSON.parse(storageService.getStorage('SEARCH_ITEMS', DEFAULT_RECENT_SEARCH));
        storageService.setStorage(
          'SEARCH_ITEMS',
          JSON.stringify({
            ...searchItemsObj,
            [accountId]: searchItemsObj[accountId] ? [result, ...recentItems].slice(0, 5) : [result],
          }),
        );
        loadRecentItems();
      }

      const hasInventoryEditAccess = permission?.AD_INVENTORY_PLACEMENTS.fullAccess;

      switch (result.entityName) {
        case toTitleCase(EntityType.Campaign):
          router.push(`${ROUTES.CAMPAIGN.BASE}/${result.fieldId}`);
          return;
        case toTitleCase(EntityType.AdItem):
          router.push(`${ROUTES.AD_ITEM.BASE}/${result.fieldId}`);
          return;
        case toTitleCase(EntityType.Creative):
          router.push({
            pathname: ROUTES.CREATIVE.BASE,
            query: { search: result.fieldId },
          });
          return;
        case toTitleCase(EntityType.AdUnit):
          if (hasInventoryEditAccess) {
            router.push(`${ROUTES.INVENTORY.EDIT_AD_UNIT}/${result.fieldId}`);
          } else {
            router.push({
              pathname: ROUTES.INVENTORY.BASE,
              query: { name: result.name },
            });
          }
          return;
        case toTitleCase(EntityType.Placement):
          if (hasInventoryEditAccess) {
            router.push(`${ROUTES.INVENTORY.EDIT_PLACEMENT}/${result.fieldId}`);
          } else {
            router.push({
              pathname: ROUTES.INVENTORY.BASE,
              query: { tab: 'placements', name: result.name },
            });
          }
          return;
      }
    },
    [
      accountId,
      loadRecentItems,
      onClose,
      permission?.AD_INVENTORY_PLACEMENTS.fullAccess,
      recentItems,
      router,
      storageService,
    ],
  );

  const handleRemoveItem = useCallback(
    (result: PlatformSearchResult) => {
      const updatedList = recentItems.filter(item => !isEqual(result, item));
      const searchItemsObj = JSON.parse(storageService.getStorage('SEARCH_ITEMS', DEFAULT_RECENT_SEARCH));

      storageService.setStorage(
        'SEARCH_ITEMS',
        JSON.stringify({
          ...searchItemsObj,
          [accountId]: updatedList,
        }),
      );
      loadRecentItems();
    },
    [accountId, loadRecentItems, recentItems, storageService],
  );

  const handleSearchChange = (text: string) => {
    setFilters(prev => ({ ...prev, text, page: 1 }));
  };

  const handleEntityChange = (entity: EntityType | 'all') => {
    setFilters(prev => ({
      ...prev,
      page: 1,
      filters: { ...prev.filters, entity: entity !== 'all' ? entity : undefined },
    }));
  };

  const handleLoadMore = useCallback(() => {
    if (!filters.text) {
      return;
    }

    const currentCount = searchResults.length;
    if (currentCount < totalCount.current && !isLoading) {
      setFilters(prev => ({ ...prev, page: Number(prev.page) + 1 }));
    }
  }, [filters.text, isLoading, searchResults.length]);

  const hasMore = Boolean(filters.text && searchResults.length < totalCount.current);
  const isLoadingMore = isLoading && Number(filters.page) > 1;

  return {
    searchEntities,
    actions: {
      handleItemClick,
      handleRemoveItem,
      handleSearchChange,
      handleEntityChange,
      handleLoadMore,
    },
    local: {
      results: recentItems,
    },
    network: {
      isLoading,
      isLoadingMore,
      hasMore,
      filters,
      results: searchResults,
      totalCount: totalCount.current,
    },
  };
};

export default useGlobalSearchPanel;
