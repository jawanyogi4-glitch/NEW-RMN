import { useEffect, useMemo, useState } from 'react';
import unionBy from 'lodash/unionBy';
import useSWR from 'swr';
import { Maybe, StatusType } from 'types';
import OffsiteChangeRequestService from '@/services/offsite-change-request/offsite-change-request.service';
import { isAlreadyInMediaPlan } from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.helper';

export type CreativeMapping = {
  id: string;
  name: string;
  status: StatusType;
  isAlreadyIncludedInMediaPlan?: boolean;
};

export type AdItemMapping = {
  id: string;
  name: string;
  status: StatusType;
  isAlreadyIncludedInMediaPlan?: boolean;
  creativeMapping?: CreativeMapping[];
};

interface ISocialConfig {
  campaignId?: string;
  isModalOpen?: boolean;
  isRepublish?: boolean;
  hasUnifiedChanges?: boolean;
}

const useSocialSubmitForReviewHelper = (options: ISocialConfig) => {
  const { campaignId, isModalOpen = false, isRepublish = false, hasUnifiedChanges = false } = options;

  const offsiteChangeRequestService = useMemo(() => new OffsiteChangeRequestService(), []);

  const { data, mutate: revalidateHierarchy } = useSWR(
    campaignId ? { key: 'unified-ad-item-mapping', campaignId } : null,
    payload =>
      offsiteChangeRequestService.getUnifiedCampaignHierarchy({
        id: payload.campaignId,
        excludeIncomplete: true,
      }),
    { revalidateOnMount: true, revalidateIfStale: true },
  );

  const adItemMapping = useMemo(
    () => (data?.adItems as Array<AdItemMapping>) ?? [],
    [data?.adItems],
  );

  const [expandedAdItem, setExpandedAdItem] = useState<AdItemMapping>();
  const [selectedEntities, setSelectedEntities] = useState<Array<AdItemMapping>>([]);
  const [adItemSearch, setAdItemSearch] = useState<string>();
  const [creativeSearch, setCreativeSearch] = useState<string>();

  const isSelectable = (status?: Maybe<StatusType>) => [StatusType.Draft].includes(status as StatusType);

  const activeAdItemMapping = useMemo(
    () => adItemMapping.filter(item => item.status !== StatusType.Inactive),
    [adItemMapping],
  );

  const selectAllStats = useMemo(() => {
    const found = activeAdItemMapping.reduce((acc, curr) => {
      const isAdItemSelectable = isSelectable(curr.status) || isAlreadyInMediaPlan(curr);
      const activeCreativesCount =
        curr.creativeMapping?.filter(creative => creative.status !== StatusType.Inactive).length || 0;
      const currentCount = activeCreativesCount + (isAdItemSelectable ? 1 : 0);
      return acc + currentCount;
    }, 0);
    const selected = selectedEntities.reduce((acc, curr) => {
      const activeCreativesCount =
        curr.creativeMapping?.filter(creative => creative.status !== StatusType.Inactive).length || 0;
      const currentCount =
        activeCreativesCount + (curr.status === StatusType.Pending || isAlreadyInMediaPlan(curr) ? 1 : 0);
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
  }, [selectedEntities, activeAdItemMapping]);

  const adItemList = useMemo(() => {
    const activeItems = adItemMapping.filter(item => item.status !== StatusType.Inactive);
    if (adItemSearch) {
      const lowerCased = adItemSearch.toLowerCase();
      return (
        activeItems.filter(
          item => item.name.toLowerCase().includes(lowerCased) || `${item.id}`.includes(lowerCased),
        ) ?? []
      );
    }
    return activeItems ?? [];
  }, [adItemSearch, adItemMapping]);

  const isAdItemEffectivelyChecked = (item: AdItemMapping) =>
    isAlreadyInMediaPlan(item) ||
    selectedEntities.some(
      entity =>
        entity.id === item.id &&
        (entity.status === StatusType.Pending || (entity.creativeMapping?.length ?? 0) > 0),
    );

  const adItemSelectAllStats = useMemo(() => {
    const selected = adItemList.filter(isAdItemEffectivelyChecked).length;
    const found = adItemList.length;
    const eligibleList = adItemList.filter(item => isSelectable(item.status));
    const checked = found > 0 && adItemList.every(isAdItemEffectivelyChecked);
    const indeterminate = selected > 0 && !checked;
    const disabled = !eligibleList.length && !adItemList.some(item => isAlreadyInMediaPlan(item));
    return {
      selected,
      found,
      checked,
      disabled,
      indeterminate,
    };
  }, [selectedEntities, adItemList]);

  /** Always read creatives from the latest hierarchy — `expandedAdItem` alone can be a stale snapshot. */
  const expandedAdItemFromHierarchy = useMemo(() => {
    if (!expandedAdItem?.id) return undefined;
    return adItemMapping.find(item => item.id === expandedAdItem.id) ?? expandedAdItem;
  }, [adItemMapping, expandedAdItem]);

  const creativeList = useMemo(() => {
    const source = expandedAdItemFromHierarchy;
    if (!source) return [];
    const baseList = (source.creativeMapping ?? []).filter(item => item.status !== StatusType.Inactive);
    if (creativeSearch) {
      const lowerCased = creativeSearch.toLowerCase();
      return baseList.filter(
        item => item.name.toLowerCase().includes(lowerCased) || `${item.id}`.includes(lowerCased),
      );
    }
    return baseList;
  }, [expandedAdItemFromHierarchy, creativeSearch]);

  const creativeSelectAllStats = useMemo(() => {
    const found = creativeList.length;
    const selectedCreativeMapping =
      selectedEntities.find(entity => entity.id === expandedAdItemFromHierarchy?.id)?.creativeMapping ?? [];

    const selectedInList = creativeList.filter(
      creative =>
        selectedCreativeMapping.some(selected => selected.id === creative.id) ||
        isAlreadyInMediaPlan(creative),
    ).length;

    const checked = found > 0 && selectedInList === found;

    return {
      selected: selectedInList,
      found,
      checked,
      indeterminate: selectedInList > 0 && selectedInList < found,
      disabled: !found,
    };
  }, [selectedEntities, creativeList, expandedAdItemFromHierarchy]);

  const canSubmit = useMemo(() => {
    const hasPendingCreativeSelection = selectedEntities.some(
      entity =>
        (entity.status === StatusType.Pending || entity.status === StatusType.Active || isSelectable(entity.status)) &&
        entity.creativeMapping?.some(creativeItem => creativeItem.status === StatusType.Pending),
    );

    if (isRepublish && hasUnifiedChanges) {
      const hasExistingMediaPlanSelection = selectedEntities.some(
        entity =>
          isAlreadyInMediaPlan(entity) ||
          entity.creativeMapping?.some(creative => isAlreadyInMediaPlan(creative)),
      );
      return hasPendingCreativeSelection || hasExistingMediaPlanSelection;
    }

    return hasPendingCreativeSelection;
  }, [selectedEntities, isRepublish, hasUnifiedChanges]);

  const hasSelectedAdItems = useMemo(() => {
    return selectedEntities.some(entity => entity.status === StatusType.Pending || isSelectable(entity.status));
  }, [selectedEntities]);

  useEffect(() => {
    if (!isModalOpen) return;
    setSelectedEntities([]);
    setExpandedAdItem(undefined);
    setAdItemSearch(undefined);
    setCreativeSearch(undefined);
    void revalidateHierarchy();
  }, [isModalOpen, revalidateHierarchy]);

  useEffect(() => {
    if (!isModalOpen || !adItemMapping.length) return;

    setSelectedEntities(prev =>
      prev
        .map((entity): AdItemMapping | null => {
          const freshAdItem = adItemMapping.find(item => item.id === entity.id);
          if (!freshAdItem || freshAdItem.status === StatusType.Inactive) {
            return null;
          }

          const activeCreatives = entity.creativeMapping?.filter(creative => {
            const freshCreative = freshAdItem.creativeMapping?.find(item => item.id === creative.id);
            return freshCreative && freshCreative.status !== StatusType.Inactive;
          });

          return {
            ...entity,
            status: freshAdItem.status,
            creativeMapping: activeCreatives,
          };
        })
        .filter((entity): entity is AdItemMapping => entity !== null)
        .filter(
          entity =>
            isAlreadyInMediaPlan(entity) ||
            isSelectable(entity.status) ||
            (entity.creativeMapping?.length ?? 0) > 0,
        ),
    );
  }, [adItemMapping, isModalOpen]);

  useEffect(() => {
    if (adItemMapping.length > 0 && !expandedAdItem?.id) {
      const initialAdItem =
        adItemMapping?.find(item => item.creativeMapping?.some(creative => creative.status !== StatusType.Inactive)) ||
        adItemMapping?.[0];
      setExpandedAdItem(initialAdItem);
    }

    if (expandedAdItem?.id) {
      const fresh = adItemMapping.find(item => item.id === expandedAdItem.id);
      if (fresh) {
        const prevCreativeIds = (expandedAdItem.creativeMapping ?? []).map(c => c.id).join(',');
        const nextCreativeIds = (fresh.creativeMapping ?? []).map(c => c.id).join(',');
        if (prevCreativeIds !== nextCreativeIds) {
          setExpandedAdItem(fresh);
        }
      }
    }

    // Pre-select items that are already in a media plan as checked and disabled
    const alreadySelectedItems = adItemMapping
      .filter(
        item =>
          isAlreadyInMediaPlan(item) ||
          item.creativeMapping?.some(
            creative => isAlreadyInMediaPlan(creative) && creative.status !== StatusType.Inactive,
          ),
      )
      .map(item => ({
        ...item,
        creativeMapping:
          item.creativeMapping?.filter(
            creative => isAlreadyInMediaPlan(creative) && creative.status !== StatusType.Inactive,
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
  }, [adItemMapping, expandedAdItem?.id]);

  const isAdItemExpanded = (item: AdItemMapping) => item.id === expandedAdItemFromHierarchy?.id;

  const isAdItemChecked = (item: AdItemMapping) => isAdItemEffectivelyChecked(item);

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
      setSelectedEntities(prev =>
        prev
          .filter(
            prevItem =>
              isAlreadyInMediaPlan(prevItem) || Number(prevItem.creativeMapping?.length) > 0,
          )
          .map(prevItem => {
            const prevStatus = adItemMapping.find(adItem => adItem.id === prevItem.id)?.status as StatusType;
            return {
              ...prevItem,
              status: prevStatus,
            };
          }),
      );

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
    const selectedAdItem = selectedEntities.find(entity => entity.id === expandedAdItemFromHierarchy?.id);
    return (
      selectedAdItem?.creativeMapping?.some(creativeEntity => creativeEntity.id === item.id) ||
      isAlreadyInMediaPlan(item)
    );
  };

  const handleCreativeCheckChange = (item: CreativeMapping) => {
    const selectedAdItem = selectedEntities.find(entity => entity.id === expandedAdItemFromHierarchy?.id);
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
    const parentAdItem = expandedAdItemFromHierarchy;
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
            ...expandedAdItemFromHierarchy,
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
    const expandedId = expandedAdItemFromHierarchy?.id;
    if (!expandedId) return;

    if (creativeSelectAllStats.checked) {
      setSelectedEntities(prev =>
        prev.map(prevItem =>
          prevItem.id === expandedId
            ? {
                ...prevItem,
                creativeMapping:
                  prevItem.creativeMapping?.filter(creative => isAlreadyInMediaPlan(creative)) ?? [],
              }
            : prevItem,
        ),
      );
      return;
    }
    const isAlreadyAddedEntity = selectedEntities.some(entity => entity.id === expandedId);
    const updatedCreativeMapping = creativeList.map(creativeItem => ({
      ...creativeItem,
      status: isAlreadyInMediaPlan(creativeItem) ? creativeItem.status : StatusType.Pending,
    }));
    if (isAlreadyAddedEntity) {
      setSelectedEntities(prev =>
        prev.map(prevItem =>
          prevItem.id === expandedId
            ? {
                ...prevItem,
                creativeMapping: updatedCreativeMapping,
              }
            : prevItem,
        ),
      );
    } else {
      const parentAdItem = expandedAdItemFromHierarchy;
      const parentStatus =
        parentAdItem && isSelectable(parentAdItem.status) ? StatusType.Pending : parentAdItem?.status;
      setSelectedEntities(prev =>
        prev.concat({
          ...parentAdItem,
          status: parentStatus,
          creativeMapping: updatedCreativeMapping,
        } as AdItemMapping),
      );
    }
  };

  const handleCheckAll = () => {
    if (selectAllStats.checked) {
      setSelectedEntities(
        activeAdItemMapping
          .filter(
            adItem =>
              isAlreadyInMediaPlan(adItem) ||
              adItem.creativeMapping?.some(creative => isAlreadyInMediaPlan(creative)),
          )
          .map(adItem => ({
            ...adItem,
            creativeMapping:
              adItem.creativeMapping?.filter(
                creative =>
                  creative.status !== StatusType.Inactive && isAlreadyInMediaPlan(creative),
              ) ?? [],
          })),
      );
      return;
    }
    setSelectedEntities(
      activeAdItemMapping.map(adItem => ({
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
      adItemMapping,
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
