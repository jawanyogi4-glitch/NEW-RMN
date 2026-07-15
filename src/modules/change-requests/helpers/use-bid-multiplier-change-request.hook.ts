import { useEffect, useState } from 'react';
import { ChangeRequest, Maybe, StatusType } from 'types';
import { ChangeRequestItemMapping } from './change-request.helper';
import {
  flattenBidMultiplierApprovalRows,
  getAllBidMultiplierApprovalRows,
  getAllCreativeLevelBidMultiplierChanges,
  getBidMultiplierChangeRequestAdItemId,
  getBidMultiplierMappingForAdItem,
  getCreativeLevelBidMultiplierChanges,
  isBidMultiplierChangeRequest,
} from './bid-multiplier-change-request.helper';

type CreativeMapping = Omit<ChangeRequestItemMapping, 'creativeMapping'>;

export type BidMultiplierDynamicSubmitPayload = {
  adItemIdValue?: number;
  leafApprovals?: Array<{ opId: string; approve: boolean }>;
  creativeMultiplierApprovalInput?: Array<{ creativeId: string; approve: boolean }>;
  approve: boolean;
};

const useBidMultiplierChangeRequest = (changeRequest?: Maybe<ChangeRequest>) => {
  const isBidMultiplierCR = isBidMultiplierChangeRequest(changeRequest);

  const [leafApprovalByOpId, setLeafApprovalByOpId] = useState<Record<string, boolean>>({});
  const [creativeLevelApprovalByCreativeId, setCreativeLevelApprovalByCreativeId] = useState<Record<string, boolean>>(
    {},
  );

  const allBidMultiplierOpIds = getAllBidMultiplierApprovalRows(changeRequest).map(row => row.opId);
  const allCreativeLevelBidMultiplierChanges = getAllCreativeLevelBidMultiplierChanges(changeRequest);
  const allCreativeLevelBidMultiplierIds = allCreativeLevelBidMultiplierChanges.map(change => change.creativeId);

  useEffect(() => {
    setLeafApprovalByOpId({});
    setCreativeLevelApprovalByCreativeId({});
  }, [changeRequest?.id]);

  const getBidMultiplierRowsForAdItem = (adItemId: number) => {
    const mapping = getBidMultiplierMappingForAdItem(changeRequest, adItemId);
    return mapping ? flattenBidMultiplierApprovalRows(mapping) : [];
  };

  const getCreativeLevelBidMultiplierChangesForAdItem = (adItemId: number) =>
    getCreativeLevelBidMultiplierChanges(changeRequest, adItemId);

  const getCreativeLevelBidMultiplierChangeForCreative = (adItemId: number, creativeId: number) =>
    getCreativeLevelBidMultiplierChanges(changeRequest, adItemId).find(
      change => Number(change.creativeId) === creativeId,
    );

  const setLeafApprovals = (opIds: string[], approve: boolean) => {
    setLeafApprovalByOpId(prev => {
      const next = { ...prev };
      opIds.forEach(opId => {
        next[opId] = approve;
      });
      return next;
    });
  };

  const setCreativeLevelApprovals = (creativeIds: string[], approve: boolean) => {
    setCreativeLevelApprovalByCreativeId(prev => {
      const next = { ...prev };
      creativeIds.forEach(creativeId => {
        next[creativeId] = approve;
      });
      return next;
    });
  };

  const updateLeafApproval = (opId: string, approve: boolean) => {
    setLeafApprovalByOpId(prev => ({ ...prev, [opId]: approve }));
  };

  const isLeafInStatus = (opId: string, approved: boolean) => leafApprovalByOpId[opId] === approved;

  let isSubmitDisabled: boolean | undefined;
  if (isBidMultiplierCR) {
    const hasLeafRows = allBidMultiplierOpIds.length > 0;
    const hasCreativeLevelChanges = allCreativeLevelBidMultiplierIds.length > 0;
    if (!hasLeafRows && !hasCreativeLevelChanges) {
      isSubmitDisabled = true;
    } else {
      const allLeavesDecided =
        !hasLeafRows || allBidMultiplierOpIds.every(opId => leafApprovalByOpId[opId] !== undefined);
      const allCreativesDecided =
        !hasCreativeLevelChanges ||
        allCreativeLevelBidMultiplierIds.every(
          creativeId => creativeLevelApprovalByCreativeId[creativeId] !== undefined,
        );
      isSubmitDisabled = !allLeavesDecided || !allCreativesDecided;
    }
  }

  const handleUpdateAllItemStatus = (options: { adItemId?: number; status: StatusType }) => {
    if (!isBidMultiplierCR) return false;

    const isApproval = options.status === StatusType.Active;

    if (!options.adItemId) {
      setLeafApprovals(allBidMultiplierOpIds, isApproval);
      setCreativeLevelApprovals(allCreativeLevelBidMultiplierIds, isApproval);
      return true;
    }

    setLeafApprovals(
      getBidMultiplierRowsForAdItem(options.adItemId).map(row => row.opId),
      isApproval,
    );
    setCreativeLevelApprovals(
      getCreativeLevelBidMultiplierChangesForAdItem(options.adItemId).map(change => change.creativeId),
      isApproval,
    );
    return true;
  };

  const handleUpdateItemStatus = (options: { adItemId: number; creativeId?: number; status: StatusType }) => {
    if (!isBidMultiplierCR) return false;

    const isApproval = options.status === StatusType.Active;

    if (options.creativeId) {
      setCreativeLevelApprovals([String(options.creativeId)], isApproval);
      return true;
    }

    setLeafApprovals(
      getBidMultiplierRowsForAdItem(options.adItemId).map(row => row.opId),
      isApproval,
    );
    setCreativeLevelApprovals(
      getCreativeLevelBidMultiplierChangesForAdItem(options.adItemId).map(change => change.creativeId),
      isApproval,
    );
    return true;
  };

  const isAdItemActionable = (item: ChangeRequestItemMapping) => {
    const leafRows = getBidMultiplierRowsForAdItem(item.id);
    const creativeChanges = getCreativeLevelBidMultiplierChangesForAdItem(item.id);
    if (!leafRows.length && !creativeChanges.length) return false;
    return !!changeRequest?.underReview;
  };

  const isCreativeActionable = (item: CreativeMapping) =>
    !!changeRequest?.underReview &&
    allCreativeLevelBidMultiplierChanges.some(change => Number(change.creativeId) === item.id);

  const isAdItemInStatus = (item: ChangeRequestItemMapping, status: StatusType) => {
    const rows = getBidMultiplierRowsForAdItem(item.id);
    const creativeChanges = getCreativeLevelBidMultiplierChangesForAdItem(item.id);
    if (!rows.length && !creativeChanges.length) return false;

    const shouldApprove = status === StatusType.Active;
    const allLeavesMatch = !rows.length || rows.every(row => leafApprovalByOpId[row.opId] === shouldApprove);
    const allCreativesMatch =
      !creativeChanges.length ||
      creativeChanges.every(change => creativeLevelApprovalByCreativeId[change.creativeId] === shouldApprove);

    return allLeavesMatch && allCreativesMatch;
  };

  const areAllAdItemInStatus = (status: StatusType) => {
    const shouldApprove = status === StatusType.Active;
    const allLeavesMatch =
      !allBidMultiplierOpIds.length || allBidMultiplierOpIds.every(opId => leafApprovalByOpId[opId] === shouldApprove);
    const allCreativesMatch =
      !allCreativeLevelBidMultiplierIds.length ||
      allCreativeLevelBidMultiplierIds.every(
        creativeId => creativeLevelApprovalByCreativeId[creativeId] === shouldApprove,
      );

    return allLeavesMatch && allCreativesMatch;
  };

  const isCreativeInStatus = (item: CreativeMapping, adItemId: number, status: StatusType) => {
    const change = getCreativeLevelBidMultiplierChangeForCreative(adItemId, item.id);
    if (!change) return false;
    return creativeLevelApprovalByCreativeId[change.creativeId] === (status === StatusType.Active);
  };

  const areAllCreativeInStatus = (adItemId: number, status: StatusType) => {
    const creativeChanges = getCreativeLevelBidMultiplierChangesForAdItem(adItemId);
    if (!creativeChanges.length) return false;

    const shouldApprove = status === StatusType.Active;
    return creativeChanges.every(change => creativeLevelApprovalByCreativeId[change.creativeId] === shouldApprove);
  };

  const getDynamicSubmitPayload = (): BidMultiplierDynamicSubmitPayload | undefined => {
    if (!isBidMultiplierCR) return undefined;

    const allLeavesApproved =
      !allBidMultiplierOpIds.length || allBidMultiplierOpIds.every(opId => leafApprovalByOpId[opId]);
    const allCreativesApproved =
      !allCreativeLevelBidMultiplierIds.length ||
      allCreativeLevelBidMultiplierIds.every(creativeId => creativeLevelApprovalByCreativeId[creativeId]);

    return {
      adItemIdValue: getBidMultiplierChangeRequestAdItemId(changeRequest),
      leafApprovals: allBidMultiplierOpIds.map(opId => ({
        opId,
        approve: leafApprovalByOpId[opId] ?? false,
      })),
      creativeMultiplierApprovalInput: allCreativeLevelBidMultiplierIds.map(creativeId => ({
        creativeId,
        approve: creativeLevelApprovalByCreativeId[creativeId] ?? false,
      })),
      approve: allLeavesApproved && allCreativesApproved,
    };
  };

  return {
    isBidMultiplierChangeRequest: isBidMultiplierCR,
    isSubmitDisabled,
    getBidMultiplierRowsForAdItem,
    getCreativeLevelBidMultiplierChangesForAdItem,
    getCreativeLevelBidMultiplierChangeForCreative,
    updateLeafApproval,
    isLeafInStatus,
    handleUpdateAllItemStatus,
    handleUpdateItemStatus,
    isAdItemActionable,
    isCreativeActionable,
    isAdItemInStatus,
    areAllAdItemInStatus,
    isCreativeInStatus,
    areAllCreativeInStatus,
    getDynamicSubmitPayload,
  };
};

export default useBidMultiplierChangeRequest;
