import unionBy from 'lodash/unionBy';
import { useEffect, useMemo, useState } from 'react';
import { Maybe, StatusType } from 'types';

export type CreativeMapping = {
  id: number;
  name: string;
  status: StatusType;
};

export type AdItemMapping = {
  id: number;
  name: string;
  status: StatusType;
  creativeMapping?: CreativeMapping[];
};

interface IConfig {
  adItemMapping: Array<AdItemMapping>;
}

const useSubmitForReviewHelper = (options: IConfig) => {
  const { adItemMapping = [] } = options;

  const [expandedAdItem, setExpandedAdItem] = useState<AdItemMapping>();
  const [selectedEntities, setSelectedEntities] = useState<Array<AdItemMapping>>([]);
  const [adItemSearch, setAdItemSearch] = useState<string>();
  const [creativeSearch, setCreativeSearch] = useState<string>();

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

  const creativeList = useMemo(() => {
    let baseList: Array<CreativeMapping> = [];
    if (expandedAdItem) {
      baseList = expandedAdItem.creativeMapping ?? [];
      if (creativeSearch) {
        const lowerCased = creativeSearch.toLowerCase();
        return baseList.filter(
          item => item.name.toLowerCase().includes(lowerCased) || `${item.id}`.includes(lowerCased),
        );
      }
    }
    return baseList;
  }, [expandedAdItem, creativeSearch, adItemMapping]);

  const isSelectable = (status?: Maybe<StatusType>) =>
    [StatusType.Draft, StatusType.Denied].includes(status as StatusType);

  const adItemSelectAllStats = useMemo(() => {
    const selected = selectedEntities.filter(entity => entity.status === StatusType.Pending).length;
    const found = adItemList.length;

    const eligibleList = adItemList.filter(item => isSelectable(item.status));
    const checked =
      selected > 0 &&
      eligibleList.length > 0 &&
      eligibleList.every(eligibleItem => selectedEntities.some(entity => entity.id === eligibleItem.id));
    const indeterminate = selected > 0 && !checked;
    const disabled = !eligibleList.length;
    return {
      selected,
      found,
      checked,
      disabled,
      indeterminate,
    };
  }, [selectedEntities, adItemList]);

  const creativeSelectAllStats = useMemo(() => {
    const found = creativeList.length;
    const selected = Number(selectedEntities.find(entity => entity.id === expandedAdItem?.id)?.creativeMapping?.length);
    const selectedCreativeList = selectedEntities.find(entity => entity.id === expandedAdItem?.id)?.creativeMapping;
    const isAllChecked = creativeList.every(item => selectedCreativeList?.some(selected => selected.id === item.id));
    const checked = selected > 0 && found > 0 && isAllChecked;
    return {
      selected,
      found,
      checked,
      indeterminate: selected > 0 && !checked,
      disabled: !found,
    };
  }, [selectedEntities, creativeList, expandedAdItem]);

  const selectAllStats = useMemo(() => {
    const found = adItemMapping.reduce((acc, curr) => {
      const isAdItemSelectable = isSelectable(curr.status);
      const currentCount = Number(curr.creativeMapping?.length) + (isAdItemSelectable ? 1 : 0);
      return acc + currentCount;
    }, 0);
    const selected = selectedEntities.reduce((acc, curr) => {
      const currentCount = Number(curr.creativeMapping?.length) + (curr.status === StatusType.Pending ? 1 : 0);
      return acc + currentCount;
    }, 0);
    const checked = selected > 0 && found > 0 && selected === found;
    const indeterminate = selected > 0 && !checked;
    return {
      found,
      selected,
      checked,
      indeterminate,
    };
  }, [selectedEntities, adItemMapping]);

  const canSubmit = useMemo(() => {
    return selectedEntities.some(
      entity =>
        entity.status === StatusType.Pending ||
        entity.creativeMapping?.some(creativeItem => creativeItem.status === StatusType.Pending),
    );
  }, [selectedEntities]);

  useEffect(() => {
    if (adItemMapping.length > 0 && !expandedAdItem?.id) {
      const initialAdItem = adItemMapping?.find(item => Number(item.creativeMapping?.length) > 0) || adItemMapping?.[0];
      setExpandedAdItem(initialAdItem);
    }
  }, [adItemMapping]);

  const isAdItemExpanded = (item: AdItemMapping) => item.id === expandedAdItem?.id;

  const isAdItemChecked = (item: AdItemMapping) =>
    selectedEntities.some(entity => entity.id === item.id && entity.status === StatusType.Pending);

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
    return selectedAdItem?.creativeMapping?.some(creativeEntity => creativeEntity.id === item.id);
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
  };

  const handleCreativeCheckAll = () => {
    if (creativeSelectAllStats.checked) {
      setSelectedEntities(prev =>
        prev.map(prevItem => (prevItem.id === expandedAdItem?.id ? { ...prevItem, creativeMapping: [] } : prevItem)),
      );
      return;
    }
    const isAlreadyAddedEntity = selectedEntities.some(entity => entity.id === expandedAdItem?.id);
    const updatedCreativeMapping = creativeList?.map(creativeItem => ({
      ...creativeItem,
      status: StatusType.Pending,
    }));
    if (isAlreadyAddedEntity) {
      setSelectedEntities(prev =>
        prev.map(prevItem =>
          prevItem.id === expandedAdItem?.id
            ? {
                ...prevItem,
                creativeMapping: unionBy(prevItem.creativeMapping ?? [], updatedCreativeMapping, 'id'),
              }
            : prevItem,
        ),
      );
    } else {
      setSelectedEntities(prev =>
        prev.concat({
          ...expandedAdItem,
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
          adItem.creativeMapping?.map(creativeItem => ({
            ...creativeItem,
            status: StatusType.Pending,
          })) ?? [],
      })),
    );
  };

  return {
    common: {
      selectedEntities,
      selectAllStats,
      canSubmit,
      isSelectable,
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

export default useSubmitForReviewHelper;
