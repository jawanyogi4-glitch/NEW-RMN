import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdItem, AdItemTargetingPerformance, StatusType, TargetingPerfDimension } from 'types';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import {
  getBidMultiplierScopeForDimension,
  getTargetingRowKey,
  isAdItemBidMultiplierActionable,
  isTargetedPerfDimension,
  isTargetingRowBidMultiplierSelectable,
  withTargetingRowIds,
} from '../bid-multiplier/bid-multiplier-row.helper';
import { AdItemPerformanceQueryVariables } from './ad-item-keyword-targeting-performance.helper';

type UseBidMultiplierTargetingPerformanceParams = {
  adItem: AdItem;
  targetingPerfDimension: TargetingPerfDimension;
  listData: AdItemTargetingPerformance[];
  listFilters: AdItemPerformanceQueryVariables['filters'];
};

const areSelectionMapsEqual = (
  a: Map<string, AdItemTargetingPerformance>,
  b: Map<string, AdItemTargetingPerformance>,
) => {
  if (a.size !== b.size) return false;
  return Array.from(a.keys()).every(key => b.get(key) === a.get(key));
};

const useBidMultiplierTargetingPerformance = ({
  adItem,
  targetingPerfDimension,
  listFilters,
  listData,
}: UseBidMultiplierTargetingPerformanceParams) => {
  const { enableBidMultiplier } = useFeatureFlag();
  const { canEditAdItem } = useAdItemDetailsView();
  const [isBidMultiplierDialogOpen, setIsBidMultiplierDialogOpen] = useState(false);
  const [selectedRowsMap, setSelectedRowsMap] = useState<Map<string, AdItemTargetingPerformance>>(new Map());
  const rowInstanceRef = useRef<{
    resetRowSelection: (defaultState?: boolean) => void;
  } | null>(null);

  const scope = getBidMultiplierScopeForDimension(targetingPerfDimension);
  const isTargetedView = isTargetedPerfDimension(targetingPerfDimension);
  const isBidMultiplierEligible =
    enableBidMultiplier && canEditAdItem && isTargetedView && isAdItemBidMultiplierActionable(adItem);

  const isBidMultiplierFeatureVisible = isBidMultiplierEligible && !listFilters?.targetingPerfGroupByType;

  const showGroupByUnavailableNotice = isBidMultiplierEligible && !!listFilters?.targetingPerfGroupByType;

  const pageRowKeys = useMemo(
    () => new Set(listData.map(row => getTargetingRowKey(row, scope))),
    [listData, scope],
  );

  const selectedRowsData = useMemo(() => Array.from(selectedRowsMap.values()), [selectedRowsMap]);
  const selectionCount = selectedRowsData.length;

  const tableData = useMemo(
    () => (isBidMultiplierFeatureVisible ? withTargetingRowIds(listData, scope) : listData),
    [isBidMultiplierFeatureVisible, listData, scope],
  );

  const clearSelection = useCallback(() => {
    rowInstanceRef.current?.resetRowSelection(true);
    setSelectedRowsMap(new Map());
  }, []);

  useEffect(() => {
    clearSelection();
  }, [targetingPerfDimension, clearSelection]);

  useEffect(() => {
    if (!isBidMultiplierFeatureVisible) {
      clearSelection();
      setIsBidMultiplierDialogOpen(false);
    }
  }, [isBidMultiplierFeatureVisible, clearSelection]);

  const isRowSelectable = useCallback(
    (row: AdItemTargetingPerformance) => isTargetingRowBidMultiplierSelectable(row, adItem),
    [adItem],
  );

  const syncPageSelection = useCallback(
    (selectedOnPage: AdItemTargetingPerformance[]) => {
      setSelectedRowsMap(prev => {
        const next = new Map(prev);
        pageRowKeys.forEach(key => next.delete(key));
        selectedOnPage.forEach(row => {
          if (isRowSelectable(row)) {
            next.set(getTargetingRowKey(row, scope), row);
          }
        });
        return areSelectionMapsEqual(prev, next) ? prev : next;
      });
    },
    [pageRowKeys, scope, isRowSelectable],
  );

  const renderTableActionButton = useCallback(
    (
      selectedOnPage: AdItemTargetingPerformance[],
      rowInstance?: { resetRowSelection: (defaultState?: boolean) => void },
    ) => {
      if (rowInstance) {
        rowInstanceRef.current = rowInstance;
      }
      if (isBidMultiplierFeatureVisible) {
        syncPageSelection(selectedOnPage);
      }
      return null;
    },
    [isBidMultiplierFeatureVisible, syncPageSelection],
  );

  const handleBidMultiplierClick = () => {
    if (selectedRowsData.length > 0) {
      setIsBidMultiplierDialogOpen(true);
    }
  };

  const openBidMultiplierForRow = useCallback(
    (row: AdItemTargetingPerformance) => {
      if (!isRowSelectable(row)) return;
      setSelectedRowsMap(new Map([[getTargetingRowKey(row, scope), row]]));
      setIsBidMultiplierDialogOpen(true);
    },
    [isRowSelectable, scope],
  );

  const handleBidMultiplierClose = () => {
    setIsBidMultiplierDialogOpen(false);
  };

  const enableRowSelection = (row: { original: AdItemTargetingPerformance }) => isRowSelectable(row.original);

  const isBidMultiplierButtonDisabled =
    !isBidMultiplierFeatureVisible || selectionCount === 0 || adItem?.status === StatusType.Pending;

  return {
    scope,
    tableData,
    isBidMultiplierFeatureVisible,
    showGroupByUnavailableNotice,
    isBidMultiplierDialogOpen,
    selectedRowsData,
    selectionCount,
    renderTableActionButton,
    handleBidMultiplierClick,
    handleBidMultiplierClose,
    openBidMultiplierForRow,
    clearSelection,
    enableRowSelection,
    isBidMultiplierButtonDisabled,
  };
};

export default useBidMultiplierTargetingPerformance;
