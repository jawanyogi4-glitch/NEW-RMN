import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { unionBy } from 'lodash';
import { PlacementFilters } from 'types';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';

export const usePlacementForDropdown = (options?: PlacementFilters) => {
  const [activePage, setActivePage] = useState<number>(1);
  const [searchText, setSearchText] = useState<string>();
  const placementService = useMemo(() => new PlacementService(), []);
  const [placementList, setPlacementList] = useState<any[]>([]);

  const { data, isLoading } = useSWR(
    {
      key: 'getAllPlacements',
      page: activePage,
      name: searchText,
      filters: options,
    },
    payload =>
      placementService.getPlacements(
        {
          page: payload.page,
          pageSize: 20,
          filters: {
            name: payload.name,
            platformId: payload.filters?.platformId,
            slotType: payload.filters?.slotType,
            showEmptyPlacements: true,
          },
        },
        { silent: true },
      ),
    {
      onSuccess: res => {
        const { content } = res;
        if (content.length) {
          const list = content.map(placement => ({
            name: placement?.name,
            id: placement?.id,
          }));
          setPlacementList(prev => (activePage === 1 ? list : unionBy(prev, list, 'id')));
        } else {
          setPlacementList([]);
        }
      },
    },
  );

  const handleSearch = (text?: string) => {
    if (searchText !== text) {
      setPlacementList([]);
      setActivePage(1);
      setSearchText(text);
    }
  };

  const handleTabularScroll = () => {
    setActivePage(prev => prev + 1);
  };

  const handleScroll = (scroll: EventTarget & HTMLUListElement) => {
    const { scrollTop, clientHeight, scrollHeight } = scroll;
    const currPosition = Math.floor(scrollHeight - scrollTop);
    if (currPosition - clientHeight <= 1) {
      const totalRecords = Number(data?.totalCount);
      const currentRecords = placementList?.length;
      if (currentRecords < totalRecords) {
        setActivePage(prev => prev + 1);
      }
    }
  };

  return {
    placementList,
    totalCount: Number(data?.totalCount),
    isLoading,
    handleSearch,
    handleScroll,
    handleTabularScroll,
  };
};
