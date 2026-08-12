import { useMemo, useState } from 'react';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import { AdSlot, AdSlotFilters, GetAdSlotsQueryVariables, PlacementInput } from 'types';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';

/** PlacementInput.adSlotIds is ID[]; Select type="table" needs full AdSlot rows as knownData */
export type PlacementFormValues = Omit<PlacementInput, 'adSlotIds'> & {
  adSlotIds?: AdSlot[];
};

export const PlacementFormInitialValues: PlacementFormValues = {
  name: '',
  platformId: '',
  slotType: '',
  adSlotIds: [],
};

export const useAdUnitListForPlacementForm = ({ invokeAPI }: { invokeAPI?: boolean } = {}) => {
  const adSlotService = useMemo(() => new AdSlotService(), []);

  const [adUnitList, setAdUnitList] = useState<Array<AdSlot>>([]);

  const [variables, setVariables] = useState<GetAdSlotsQueryVariables>({
    page: 1,
    pageSize: 10,
    sort: '+name',
  });

  const { data, isLoading, isValidating } = useSWR(
    invokeAPI ? { key: 'ad-units-placement-form', variables, setAdUnitList } : null,
    payload => adSlotService.getAllAdSlots(payload.variables, { silent: true }),
    {
      onSuccess: response => {
        const updatedContent = (response.data.adSlots.content ?? []) as Array<AdSlot>;
        setAdUnitList(prev => (variables.page === 1 ? updatedContent : unionBy(prev, updatedContent, 'id')));
      },
    },
  );

  const totalCount = Number(data?.data?.adSlots?.totalCount);
  const hasNextPage = totalCount > Number(adUnitList.length);

  const handleFilterChange = (filters?: AdSlotFilters) => {
    setVariables(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...(prev.filters ?? {}),
        ...(filters ?? {}),
      },
    }));
  };

  const handleScroll = () => {
    if (!isLoading && !isValidating && hasNextPage) {
      setVariables(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    list: adUnitList,
    totalCount,
    hasNextPage,
    isLoading: isLoading || isValidating,
    handleFilterChange,
    handleScroll,
  };
};
