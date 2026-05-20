import { useEffect, useMemo, useState } from 'react';
import unionBy from 'lodash/unionBy';
import useSWR from 'swr';
import { Maybe, StatusType } from 'types';
import OffsiteChangeRequestService from '@/services/offsite-change-request/offsite-change-request.service';

export type CreativeMapping = {
  id: string;
  name: string;
  status: StatusType;
};

export type AdItemMapping = {
  id: string;
  name: string;
  status: StatusType;
  creativeMapping?: CreativeMapping[];
};

interface ISocialConfig {
  campaignId?: string;
}

const useSocialSubmitForReviewHelper = (options: ISocialConfig) => {
  const { campaignId } = options;

  const offsiteChangeRequestService = useMemo(() => new OffsiteChangeRequestService(), []);

  const { data } = useSWR({ key: 'unified-ad-item-mapping', campaignId }, payload =>
    payload.campaignId
      ? offsiteChangeRequestService.getUnifiedCampaignHierarchy({
          id: payload.campaignId,
          excludeIncomplete: true,
        })
      : undefined,
  );

  const adItemMapping = (data?.adItems as Array<AdItemMapping>) ?? [];

  const [expandedAdItem, setExpandedAdItem] = useState<AdItemMapping>();
  const [selectedEntities, setSelectedEntities] = useState<Array<AdItemMapping>>([]);
  const [adItemSearch, setAdItemSearch] = useState<string>();
  const [creativeSearch, setCreativeSearch] = useState<string>();

  const isSelectable = (status?: Maybe<StatusType>) => [StatusType.Draft].includes(status as StatusType);
  const isAlreadyInMediaPlan = (status?: Maybe<StatusType>) =>
    [StatusType.Active, StatusType.Pending, StatusType.Completed].includes(status as StatusType);

  const selectAllStats = useMemo(() => {
    const found = adItemMapping.reduce((acc, curr) => {
      const isAdItemSelectable = isSelectable(curr.status) || isAlreadyInMediaPlan(curr.status);
      const activeCreativesCount =
        curr.creativeMapping?.filter(creative => creative.status !== StatusType.Inactive).length || 0;
      const currentCount = activeCreativesCount + (isAdItemSelectable ? 1 : 0);
      return acc + currentCount;
    }, 0);
    const selected = selectedEntities.reduce((acc, curr) => {
      const activeCreativesCount =
        curr.creativeMapping?.filter(creative => creative.status !== StatusType.Inactive).length || 0;
      const currentCount =
        activeCreativesCount + (curr.status === StatusType.Pending || isAlreadyInMediaPlan(curr.status) ? 1 : 0);
      return acc + currentCount;
    }, 0);
    const checked = selected > 0 && found > 0 && selected === found;
    const indeterminate = selected > 0 && selected < found;
    return {
      found,
      selected,
      checked,
      indeterminate,
    };
  }, [selectedEntities, adItemMapping]);

  const adItemList = useMemo(() => {
    if (adItemSearch) {
      const lowerCased = adItemSearch.toLowerCase();
      return (
        adItemMapping.filter(
          item => item.name.toLowerCase().includes(lowerCased) || `${item.id}`.includes(lowerCased),
        ) ?? []
      );
    }
    return adItemMapping ?? [];
  }, [adItemSearch, adItemMapping]);

  const adItemSelectAllStats = useMemo(() => {
    const selected = selectedEntities.filter(
      entity => entity.status === StatusType.Pending || isAlreadyInMediaPlan(entity.status),
    ).length;
    const found = adItemList.length;

    const eligibleList = adItemList.filter(item => isSelectable(item.status));
    const alreadySelectedList = adItemList.filter(item => isAlreadyInMediaPlan(item.status));
    const checked =
      (selected > 0 &&
        eligibleList.length > 0 &&
        eligibleList.every(eligibleItem => selectedEntities.some(entity => entity.id === eligibleItem.id))) ||
      (alreadySelectedList.length > 0 &&
        alreadySelectedList.every(item => selectedEntities.some(entity => entity.id === item.id)));
    const indeterminate = selected > 0 && !checked;
    const disabled = !eligibleList.length && !alreadySelectedList.length;
    return {
      selected,
      found,
      checked,
      disabled,
      indeterminate,
    };
  }, [selectedEntities, adItemList]);

  const creativeList = useMemo(() => {
    let baseList: Array<CreativeMapping> = [];
    if (expandedAdItem) {
      baseList = (expandedAdItem.creativeMapping ?? []).filter(item => item.status !== StatusType.Inactive);
      if (creativeSearch) {
        const lowerCased = creativeSearch.toLowerCase();
        return baseList.filter(
          item => item.name.toLowerCase().includes(lowerCased) || `${item.id}`.includes(lowerCased),
        );
      }
    }
    return baseList;
  }, [expandedAdItem, creativeSearch, adItemMapping]);

  const creativeSelectAllStats = useMemo(() => {
    const found = creativeList.length;
    const selectedCreativeMapping =
      selectedEntities.find(entity => entity.id === expandedAdItem?.id)?.creativeMapping || [];

    // Count unique selected creatives (avoid double counting already selected ones)
    const selectedCreativeIds = new Set(selectedCreativeMapping.map(c => c.id));
    const alreadySelectedCreatives = creativeList.filter(creative => isAlreadyInMediaPlan(creative.status));
    alreadySelectedCreatives.forEach(creative => selectedCreativeIds.add(creative.id));

    const selected = selectedCreativeIds.size;
    const checked = selected > 0 && found > 0 && selected === found;

    return {
      selected,
      found,
      checked,
      indeterminate: selected > 0 && !checked,
      disabled: !found,
    };
  }, [selectedEntities, creativeList, expandedAdItem]);

  const canSubmit = useMemo(() => {
    return selectedEntities.some(
      entity =>
        (entity.status === StatusType.Pending || entity.status === StatusType.Active || isSelectable(entity.status)) &&
        entity.creativeMapping?.some(creativeItem => creativeItem.status === StatusType.Pending),
    );
  }, [selectedEntities]);

  const hasSelectedAdItems = useMemo(() => {
    return selectedEntities.some(entity => entity.status === StatusType.Pending || isSelectable(entity.status));
  }, [selectedEntities]);

  useEffect(() => {
    if (adItemMapping.length > 0 && !expandedAdItem?.id) {
      const initialAdItem =
        adItemMapping?.find(item => item.creativeMapping?.some(creative => creative.status !== StatusType.Inactive)) ||
        adItemMapping?.[0];
      setExpandedAdItem(initialAdItem);
    }

    // Pre-select items that are already in a media plan as checked and disabled
    const alreadySelectedItems = adItemMapping
      .filter(
        item =>
          isAlreadyInMediaPlan(item.status) ||
          item.creativeMapping?.some(
            creative => isAlreadyInMediaPlan(creative.status) && creative.status !== StatusType.Inactive,
          ),
      )
      .map(item => ({
        ...item,
        creativeMapping:
          item.creativeMapping?.filter(
            creative => isAlreadyInMediaPlan(creative.status) && creative.status !== StatusType.Inactive,
          ) || [],
      }));

    if (alreadySelectedItems.length > 0) {
      setSelectedEntities(prev => {
        const newEntities = alreadySelectedItems.filter(
          item => !prev.some(existingItem => existingItem.id === item.id),
        );
        return [...prev, ...newEntities];
      });
    }
  }, [adItemMapping]);

  const isAdItemExpanded = (item: AdItemMapping) => item.id === expandedAdItem?.id;

  const isAdItemChecked = (item: AdItemMapping) =>
    selectedEntities.some(
      entity => entity.id === item.id && (entity.status === StatusType.Pending || isAlreadyInMediaPlan(entity.status)),
    );

  const handleAdItemCheckChange = (item: AdItemMapping) => {
    const alreadyAddedEntity = selectedEntities.find(entity => entity.id === item.id);
    const isAlreadyChecked = alreadyAddedEntity?.status === StatusType.Pending;
    setSelectedEntities(prev => {
      if (alreadyAddedEntity?.id) {
        return prev.map(prevItem =>
          prevItem.id === alreadyAddedEntity.id
            ? {
                ...alreadyAddedEntity,
                status: !isAlreadyChecked && isSelectable(item.status) ? StatusType.Pending : item.status,
              }
            : prevItem,
        );
      }
      return prev.concat([
        {
          id: item.id,
          name: item.name,
          status: isSelectable(item.status) ? StatusType.Pending : item.status,
          creativeMapping: [],
        },
      ]);
    });
  };

  const handleAdItemCheckAll = () => {
    if (adItemSelectAllStats.checked) {
      setSelectedEntities(prev => {
        const filteredItems = prev.filter(prevItem => Number(prevItem.creativeMapping?.length) > 0);
        if (filteredItems.length) {
          return filteredItems.map(prevItem => {
            const prevStatus = adItemMapping.find(adItem => adItem.id === prevItem.id)?.status as StatusType;
            return {
              ...prevItem,
              status: prevStatus,
            };
          });
        }
        return filteredItems;
      });

      return;
    }
    const eligibleEntities: Array<AdItemMapping> = adItemList
      .filter(item => isSelectable(item.status))
      .map(item => ({
        id: item.id,
        name: item.name,
        status: StatusType.Pending,
        creativeMapping: [],
      }));
    setSelectedEntities(prev =>
      unionBy(
        prev.map(prevItem => ({
          ...prevItem,
          status: isSelectable(prevItem.status) ? StatusType.Pending : prevItem.status,
        })),
        eligibleEntities,
        'id',
      ),
    );
  };

  const isCreativeChecked = (item: CreativeMapping) => {
    const selectedAdItem = selectedEntities.find(entity => entity.id === expandedAdItem?.id);
    return (
      selectedAdItem?.creativeMapping?.some(creativeEntity => creativeEntity.id === item.id) ||
      isAlreadyInMediaPlan(item.status)
    );
  };

  const handleCreativeCheckChange = (item: CreativeMapping) => {
    const selectedAdItem = selectedEntities.find(entity => entity.id === expandedAdItem?.id);
    if (selectedAdItem?.id) {
      const isChecked = selectedAdItem?.creativeMapping?.some(entity => entity.id === item.id);
      const updatedAdItem = {
        ...selectedAdItem,
        creativeMapping: isChecked
          ? selectedAdItem.creativeMapping?.filter(creativeEntity => creativeEntity.id !== item.id)
          : selectedAdItem.creativeMapping?.concat([
              {
                id: item.id,
                name: item.name,
                status: StatusType.Pending,
              },
            ]),
      };
      if (!updatedAdItem.creativeMapping?.length) {
        setSelectedEntities(prev => prev.filter(prevItem => prevItem.id !== selectedAdItem.id));
      } else {
        setSelectedEntities(prev =>
          prev.map(prevItem => (prevItem.id === updatedAdItem.id ? updatedAdItem : prevItem)),
        );
      }
      return;
    }
    // When adding a creative to an ad item that's not yet selected,
    // ensure the parent ad item is also marked as selected if it's selectable
    const parentAdItem = expandedAdItem;
    if (parentAdItem && isSelectable(parentAdItem.status)) {
      setSelectedEntities(prev =>
        prev.concat([
          {
            ...parentAdItem,
            status: StatusType.Pending, // Ensure parent ad item is selected
            creativeMapping: [
              {
                id: item.id,
                name: item.name,
                status: StatusType.Pending,
              },
            ],
          } as AdItemMapping,
        ]),
      );
    } else {
      // If parent ad item is not selectable, still add creative but keep original status
      setSelectedEntities(prev =>
        prev.concat([
          {
            ...expandedAdItem,
            creativeMapping: [
              {
                id: item.id,
                name: item.name,
                status: StatusType.Pending,
              },
            ],
          } as AdItemMapping,
        ]),
      );
    }
  };

  const handleCreativeCheckAll = () => {
    if (creativeSelectAllStats.checked) {
      setSelectedEntities(prev =>
        prev.map(prevItem => (prevItem.id === expandedAdItem?.id ? { ...prevItem, creativeMapping: [] } : prevItem)),
      );
      return;
    }
    const isAlreadyAddedEntity = selectedEntities.some(entity => entity.id === expandedAdItem?.id);
    const updatedCreativeMapping = expandedAdItem?.creativeMapping?.map(creativeItem => ({
      ...creativeItem,
      status: StatusType.Pending,
    }));
    if (isAlreadyAddedEntity) {
      setSelectedEntities(prev =>
        prev.map(prevItem =>
          prevItem.id === expandedAdItem?.id
            ? {
                ...prevItem,
                creativeMapping: updatedCreativeMapping,
              }
            : prevItem,
        ),
      );
    } else {
      // Ensure parent ad item is selected when selecting all creatives
      const parentAdItem = expandedAdItem;
      const parentStatus =
        parentAdItem && isSelectable(parentAdItem.status) ? StatusType.Pending : parentAdItem?.status;
      setSelectedEntities(prev =>
        prev.concat({
          ...expandedAdItem,
          status: parentStatus,
          creativeMapping: updatedCreativeMapping,
        } as AdItemMapping),
      );
    }
  };

  const handleCheckAll = () => {
    if (selectAllStats.checked) {
      setSelectedEntities([]);
      return;
    }
    setSelectedEntities(
      adItemMapping.map(adItem => ({
        ...adItem,
        status: isSelectable(adItem.status) ? StatusType.Pending : adItem.status,
        creativeMapping:
          adItem.creativeMapping
            ?.filter(creativeItem => creativeItem.status !== StatusType.Inactive)
            .map(creativeItem => ({
              ...creativeItem,
              status: StatusType.Pending,
            })) ?? [],
      })),
    );
  };

  const getCompleteCreativeIds = (selectedItem: AdItemMapping, originalAdItems: AdItemMapping[]) => {
    const originalAdItem = originalAdItems.find(item => item.id === selectedItem.id);
    const selectedCreativeIds = selectedItem.creativeMapping?.map(creative => creative.id) ?? [];
    const inactiveCreativeIds =
      originalAdItem?.creativeMapping
        ?.filter(creative => creative.status === StatusType.Inactive)
        .map(creative => creative.id) ?? [];

    return [...selectedCreativeIds, ...inactiveCreativeIds];
  };

  return {
    common: {
      selectedEntities,
      selectAllStats,
      canSubmit,
      hasSelectedAdItems,
      isSelectable,
      isAlreadyInMediaPlan,
      getCompleteCreativeIds,
      handleCheckAll,
    },
    adItem: {
      list: adItemList,
      selectAllStats: adItemSelectAllStats,
      handleSearch: setAdItemSearch,
      handleExpand: setExpandedAdItem,
      handleCheck: handleAdItemCheckChange,
      handleCheckAll: handleAdItemCheckAll,
      isExpanded: isAdItemExpanded,
      isChecked: isAdItemChecked,
    },
    creative: {
      list: creativeList,
      selectAllStats: creativeSelectAllStats,
      handleSearch: setCreativeSearch,
      handleCheck: handleCreativeCheckChange,
      handleCheckAll: handleCreativeCheckAll,
      isChecked: isCreativeChecked,
    },
  };
};

export default useSocialSubmitForReviewHelper;
