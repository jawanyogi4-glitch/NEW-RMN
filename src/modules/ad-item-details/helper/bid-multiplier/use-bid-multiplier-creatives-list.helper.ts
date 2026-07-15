import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdItem, Creative, StatusType } from 'types';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import {
  getCreativeRowKey,
  isAdItemBidMultiplierActionable,
  isCreativeBidMultiplierSelectable,
} from './bid-multiplier-row.helper';

type UseBidMultiplierCreativesListParams = {
  adItem: AdItem;
  listData: Creative[];
};

const areCreativeMapsEqual = (a: Map<string, Creative>, b: Map<string, Creative>) => {
  if (a.size !== b.size) return false;
  return Array.from(a.keys()).every(key => b.get(key) === a.get(key));
};

const useBidMultiplierCreativesList = ({ adItem, listData }: UseBidMultiplierCreativesListParams) => {
  const { enableBidMultiplier } = useFeatureFlag();
  const { canEditAdItem } = useAdItemDetailsView();

  const [isBidMultiplierDialogOpen, setIsBidMultiplierDialogOpen] = useState(false);
  const [dialogCreatives, setDialogCreatives] = useState<Creative[]>([]);
  const [selectedCreativesMap, setSelectedCreativesMap] = useState<Map<string, Creative>>(new Map());
  const lastPageSelectionSignatureRef = useRef<string>('');
  const hydratedPageSignatureRef = useRef<string>('');
  const isHydratingSelectionRef = useRef<boolean>(false);
  const rowInstanceRef = useRef<{
    resetRowSelection: (defaultState?: boolean) => void;
    setRowSelection: (updater: Record<string, boolean>) => void;
  } | null>(null);

  const isBidMultiplierFeatureVisible = enableBidMultiplier && canEditAdItem && isAdItemBidMultiplierActionable(adItem);

  const pageCreativeKeysSignature = useMemo(() => listData.map(getCreativeRowKey).sort().join('|'), [listData]);
  const selectedCreatives = useMemo(() => Array.from(selectedCreativesMap.values()), [selectedCreativesMap]);
  const goalBid = Number(adItem?.goalTarget ?? adItem?.currentBidAmount ?? 0);

  useEffect(() => {
    lastPageSelectionSignatureRef.current = '';
    hydratedPageSignatureRef.current = '';
    setSelectedCreativesMap(new Map());
    setDialogCreatives([]);
    isHydratingSelectionRef.current = false;
    rowInstanceRef.current?.resetRowSelection(true);
  }, [adItem?.id]);

  const isRowSelectable = useCallback(
    (creative: Creative) => isCreativeBidMultiplierSelectable(creative, adItem),
    [adItem],
  );

  const syncPageSelection = useCallback(
    (selectedOnPage: Creative[]) => {
      const pageKeySet = new Set(pageCreativeKeysSignature ? pageCreativeKeysSignature.split('|') : []);
      const selectedPageKeys = selectedOnPage.filter(isRowSelectable).map(getCreativeRowKey).sort();
      const signature = `${pageCreativeKeysSignature}#${selectedPageKeys.join(',')}`;

      if (signature === lastPageSelectionSignatureRef.current) {
        return;
      }
      lastPageSelectionSignatureRef.current = signature;

      setSelectedCreativesMap(prev => {
        const next = new Map(prev);
        pageKeySet.forEach(key => next.delete(key));
        selectedOnPage.forEach(creative => {
          if (isRowSelectable(creative)) {
            next.set(getCreativeRowKey(creative), creative);
          }
        });
        return areCreativeMapsEqual(prev, next) ? prev : next;
      });
    },
    [pageCreativeKeysSignature, isRowSelectable],
  );

  const renderTableActionButton = useCallback(
    (
      selectedOnPage: Creative[],
      rowInstance?: {
        resetRowSelection: (defaultState?: boolean) => void;
        setRowSelection: (updater: Record<string, boolean>) => void;
      },
    ) => {
      if (rowInstance) {
        rowInstanceRef.current = rowInstance;
      }

      if (isHydratingSelectionRef.current) {
        isHydratingSelectionRef.current = false;
        return null;
      }

      if (rowInstanceRef.current && hydratedPageSignatureRef.current !== pageCreativeKeysSignature) {
        const selectionState = listData.reduce<Record<string, boolean>>((acc, creative, index) => {
          if (selectedCreativesMap.has(getCreativeRowKey(creative))) {
            acc[String(index)] = true;
          }
          return acc;
        }, {});

        hydratedPageSignatureRef.current = pageCreativeKeysSignature;
        isHydratingSelectionRef.current = true;
        rowInstanceRef.current.resetRowSelection(true);
        rowInstanceRef.current.setRowSelection(selectionState);
        return null;
      }

      if (isBidMultiplierFeatureVisible) {
        syncPageSelection(selectedOnPage);
      }
      return null;
    },
    [isBidMultiplierFeatureVisible, syncPageSelection, listData, selectedCreativesMap, pageCreativeKeysSignature],
  );

  const handleBidMultiplierClick = () => {
    if (!selectedCreatives.length) return;
    setDialogCreatives([...selectedCreatives]);
    setIsBidMultiplierDialogOpen(true);
  };

  const handleBidMultiplierClose = () => {
    setIsBidMultiplierDialogOpen(false);
    setDialogCreatives([]);
  };

  const clearSelection = () => {
    lastPageSelectionSignatureRef.current = '';
    hydratedPageSignatureRef.current = '';
    isHydratingSelectionRef.current = false;
    rowInstanceRef.current?.resetRowSelection(true);
    setSelectedCreativesMap(new Map());
  };

  const enableRowSelection = useCallback(
    (row: { original: Creative }) => !!(isBidMultiplierFeatureVisible && isRowSelectable(row.original)),
    [isBidMultiplierFeatureVisible, isRowSelectable],
  );

  const isBidMultiplierButtonDisabled =
    !isBidMultiplierFeatureVisible || selectedCreatives.length === 0 || adItem?.status === StatusType.Pending;

  return {
    isBidMultiplierFeatureVisible,
    isBidMultiplierDialogOpen,
    dialogCreatives,
    selectedCreatives,
    goalBid,
    renderTableActionButton,
    handleBidMultiplierClick,
    handleBidMultiplierClose,
    clearSelection,
    enableRowSelection,
    isBidMultiplierButtonDisabled,
  };
};

export default useBidMultiplierCreativesList;
