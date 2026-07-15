import { createContext, PropsWithChildren, useEffect, useMemo, useState } from 'react';
import { CarterCheckbox, CarterTextArea, Typography } from 'shyftlabs-dsl';
import {
  AdItemInput,
  ApproveChangeRequestUnderReviewMutationVariables,
  ChangeRequest,
  ChangeRequestInput,
  CreativeInput,
  Maybe,
  ProductMapping,
  StatusType,
} from 'types';
import { isEqual } from 'lodash';
import { CopyIcon } from '@/lib/icons';
import { closeDialog, showDialog } from '@/redux/actions';
import { ChangeRequestComparisonFields } from '../helpers/change-request-comparison.helper';
import {
  flattenBidMultiplierApprovalRows,
  getCreativeLevelBidMultiplierChanges,
} from '../helpers/bid-multiplier-change-request.helper';
import { ChangeRequestItemMapping, getChangeRequestAdItemMapping } from '../helpers/change-request.helper';
import useBidMultiplierChangeRequest from '../helpers/use-bid-multiplier-change-request.hook';
import useDynamicChangeRequest from '../helpers/use-dynamic-change-request.hook';
import styles from './change-request-details-provider.module.scss';

export type { ChangeRequestItemMapping };

type CreativeMapping = Omit<ChangeRequestItemMapping, 'creativeMapping'>;

type AdItemMetaData = AdItemInput & {
  walletName?: string;
  platformsMapping?: Array<{ id: number; name: string }>;
  adSlotsMapping?: Array<{ id: number; name: string; status: boolean }>;
  placementsMapping?: Array<{ id: number; name: string }>;
  pageCategoryMapping?: Array<{ id: string; name: string; isPageCategoryExact: boolean }>;
  cohortMapping?: Array<{ id: number; name: string }>;
  sharedWalletName?: string;
};
type CreativeMetaData = CreativeInput & {
  pageCategoryMapping: Array<{ id: string; name: string; isPageCategoryExact: boolean }>;
  productMapping?: Array<ProductMapping>;
};

export type ReturnTypeByType<T extends 'ad-item' | 'creative'> = T extends 'ad-item'
  ? AdItemMetaData
  : T extends 'creative'
  ? CreativeMetaData
  : never;

export type CombinedChangeRequestSubmitType =
  | { type: 'normal'; input: ChangeRequestInput }
  | { type: 'dynamic'; input: ApproveChangeRequestUnderReviewMutationVariables };

type ChangeRequestContextType = {
  originalRequest?: Maybe<ChangeRequest>;
  adItemMapping?: Array<ChangeRequestItemMapping>;
  approvalStatus?: Array<ChangeRequestItemMapping>;
  expandedAdItems: Array<string>;
  isDynamicApproval: boolean;
  isBidMultiplierChangeRequest: boolean;
  isArchived: boolean;
  isSubmitDisabled: boolean;
  isComparisonLoading: boolean;
  overallStatus?: string;
  comparisonFields?: ChangeRequestComparisonFields;
  getItemUpdatedFields: <T extends 'ad-item' | 'creative'>(itemId: number, type: T) => ReturnTypeByType<T> | undefined;
  getChangedKeys: (itemId: number, type: 'ad-item' | 'creative' | 'companion', originalObj: any) => Array<string>;
  toggleAdItemExpansionState: (action: ExpandAction) => void;
  updateAllItemStatus: (options: { adItemId?: number; adItemName?: string; status: StatusType }) => void;
  updateItemStatus: (options: { adItemId: number; creativeId?: number; status: StatusType }) => void;
  isAdItemActionable: (item: ChangeRequestItemMapping) => boolean;
  isCreativeActionable: (item: CreativeMapping) => boolean;
  isAdItemInStatus: (item: ChangeRequestItemMapping, status: StatusType) => boolean;
  areAllAdItemInStatus: (status: StatusType) => boolean;
  isCreativeInStatus: (item: CreativeMapping, adItemId: number, status: StatusType) => boolean;
  areAllCreativeInStatus: (adItem: number, status: StatusType) => boolean;
  getBidMultiplierRowsForAdItem: (adItemId: number) => ReturnType<typeof flattenBidMultiplierApprovalRows>;
  getCreativeLevelBidMultiplierChangesForAdItem: (
    adItemId: number,
  ) => ReturnType<typeof getCreativeLevelBidMultiplierChanges>;
  getCreativeLevelBidMultiplierChangeForCreative: (
    adItemId: number,
    creativeId: number,
  ) => ReturnType<typeof getCreativeLevelBidMultiplierChanges>[number] | undefined;
  updateLeafApproval: (opId: string, approve: boolean) => void;
  isLeafInStatus: (opId: string, approved: boolean) => boolean;
  handleSubmitChangeRequest: () => void;
};

type ExpandAction = { type: 'all' } | { type: 'toggle'; id: string };

type ChangeRequestDetailsProviderType = {
  changeRequest?: Maybe<ChangeRequest>;
  onSubmit: (changeRequest: CombinedChangeRequestSubmitType) => Promise<void>;
};

export const ChangeRequestDetailsContext = createContext<ChangeRequestContextType>({
  isDynamicApproval: false,
  isBidMultiplierChangeRequest: false,
  isArchived: false,
  isSubmitDisabled: false,
  isComparisonLoading: false,
  expandedAdItems: [],
  getItemUpdatedFields: () => undefined,
  toggleAdItemExpansionState: () => {},
  updateAllItemStatus: () => {},
  updateItemStatus: () => {},
  isAdItemActionable: () => false,
  isCreativeActionable: () => false,
  isAdItemInStatus: () => false,
  areAllAdItemInStatus: () => false,
  isCreativeInStatus: () => false,
  areAllCreativeInStatus: () => false,
  getBidMultiplierRowsForAdItem: () => [],
  getCreativeLevelBidMultiplierChangesForAdItem: () => [],
  getCreativeLevelBidMultiplierChangeForCreative: () => undefined,
  updateLeafApproval: () => {},
  isLeafInStatus: () => false,
  handleSubmitChangeRequest: () => {},
  getChangedKeys: () => [],
});

const ChangeRequestDetailsProvider: React.FC<PropsWithChildren<ChangeRequestDetailsProviderType>> = props => {
  const { changeRequest, onSubmit } = props;

  const adItemMapping = useMemo(() => getChangeRequestAdItemMapping(changeRequest) ?? [], [changeRequest]);

  const [approvalStatus, setApprovalStatus] = useState<Array<ChangeRequestItemMapping>>(
    () => getChangeRequestAdItemMapping(changeRequest) ?? [],
  );

  const [expandedAdItems, setExpandedAdItems] = useState<Array<string>>(() => {
    const mapping = getChangeRequestAdItemMapping(changeRequest) ?? [];
    return mapping.length > 0 ? [String(mapping[0].id)] : [];
  });

  const bidMultiplier = useBidMultiplierChangeRequest(changeRequest);
  const { isBidMultiplierChangeRequest: isBidMultiplierCR } = bidMultiplier;

  const dynamicChangeRequest = useDynamicChangeRequest(changeRequest, isBidMultiplierCR);
  const {
    isDynamicApproval,
    isArchived,
    isComparisonLoading,
    comparisonFields,
    getItemUpdatedFields,
    getChangedKeys,
    handleUpdateItemStatus: handleDynamicUpdateItemStatus,
    isInApprovalStatus,
    isAdItemActionable: isDynamicAdItemActionable,
    isCreativeActionable: isDynamicCreativeActionable,
    isSubmitDisabled: isDynamicSubmitDisabled,
    getApproveForSubmit,
  } = dynamicChangeRequest;

  useEffect(() => {
    setApprovalStatus(adItemMapping);
    setExpandedAdItems(adItemMapping.length > 0 ? [String(adItemMapping[0].id)] : []);
  }, [changeRequest?.id]);

  const isSubmitDisabled = useMemo(() => {
    if (isBidMultiplierCR) {
      return bidMultiplier.isSubmitDisabled ?? true;
    }
    if (isDynamicApproval) {
      return isDynamicSubmitDisabled ?? true;
    }
    return isEqual(approvalStatus, adItemMapping);
  }, [
    approvalStatus,
    isDynamicApproval,
    isBidMultiplierCR,
    bidMultiplier.isSubmitDisabled,
    isDynamicSubmitDisabled,
    adItemMapping,
  ]);

  const overallStatus = useMemo(() => {
    const creatives: CreativeMapping[] = [];
    approvalStatus.forEach(el => {
      el.creativeMapping?.forEach(creativeItem => creatives.push(creativeItem));
    });
    if (changeRequest?.campaignStatus === StatusType.Active) {
      return StatusType.Active;
    }

    const allStatuses = [...approvalStatus.map(item => item.status), ...creatives.map(item => item.status)];

    const hasActive = allStatuses.includes(StatusType.Active);
    const hasPending = allStatuses.includes(StatusType.Pending);
    const hasDenied = allStatuses.includes(StatusType.Denied);

    if (hasActive) {
      return StatusType.Active;
    }
    if (hasDenied) {
      return StatusType.Denied;
    }
    if (hasPending) {
      return StatusType.Pending;
    }
    return '';
  }, [approvalStatus, changeRequest]);

  const toggleAdItemExpansionState = (action: ExpandAction) => {
    if (action.type === 'all') {
      setExpandedAdItems(prev => {
        const isExpanded = prev.length === adItemMapping.length;
        return isExpanded ? [] : adItemMapping.map(item => String(item.id));
      });
    } else {
      setExpandedAdItems(prev => {
        const isExpanded = prev.includes(action.id);
        return isExpanded ? prev.filter(id => id !== action.id) : [...prev, action.id];
      });
    }
  };

  const isPreviousAdItemStatusPending = (adItemId: number) =>
    adItemMapping.find(item => item.id === adItemId)?.status === StatusType.Pending;

  const updateAllAdItems = (status: StatusType, updateCreatives: boolean = true) => {
    setApprovalStatus(
      prev =>
        prev.map(adItem => {
          return {
            ...adItem,
            ...(isPreviousAdItemStatusPending(adItem.id) && {
              status,
            }),
            ...(updateCreatives && {
              creativeMapping: adItem.creativeMapping?.map(creative => ({
                ...creative,
                status,
              })),
            }),
          };
        }) ?? [],
    );
  };

  const updateAllCreatives = (adItemId: number, status: StatusType) => {
    setApprovalStatus(prev =>
      prev.map(adItem => {
        if (adItem.id !== adItemId) return adItem;

        return {
          ...adItem,
          creativeMapping: adItem.creativeMapping?.map(creative => ({
            ...creative,
            status,
          })),
        };
      }),
    );
  };

  const updateAllItemStatus = (options: { adItemId?: number; adItemName?: string; status: StatusType }) => {
    const { adItemId, adItemName, status } = options;
    const isApproval = status === StatusType.Active;

    if (bidMultiplier.handleUpdateAllItemStatus({ adItemId, status })) {
      return;
    }

    if (adItemId) {
      showDialog({
        variant: isApproval ? 'active' : 'danger',
        title: isApproval ? 'Approve All Creatives ?' : 'Reject All Creatives ?',
        description: (
          <Typography>
            You're about to {isApproval ? 'approve' : 'reject'} all Creatives under Ad Item{' '}
            <strong>{adItemName}</strong>
          </Typography>
        ),
        confirmButtonProps: {
          label: isApproval ? 'Yes, Approve' : 'Yes, Reject',
          onClick: () => updateAllCreatives(adItemId, status),
        },
        rejectButtonProps: {
          label: 'Cancel',
        },
      });
    } else {
      let checked = true;
      const hasCreative = approvalStatus.some(item => Number(item.creativeMapping?.length) > 0);
      showDialog({
        variant: isApproval ? 'active' : 'danger',
        title: isApproval ? 'Approve All Ad Items ?' : 'Reject All Ad Items ?',
        description: (
          <div className={styles.container}>
            <Typography>{`You're about to ${isApproval ? 'approve' : 'reject'} all Ad Items on this page.`}</Typography>
            {hasCreative && (
              <CarterCheckbox
                onChange={e => {
                  checked = e.target.checked;
                }}
                defaultChecked
                label={`${isApproval ? 'Approve' : 'Reject'} all creatives linked to these Ad Items`}
              />
            )}
          </div>
        ),
        confirmButtonProps: {
          label: isApproval ? 'Yes, Approve' : 'Yes, Reject',
          onClick: () => updateAllAdItems(status, checked),
        },
        rejectButtonProps: {
          label: 'Cancel',
        },
      });
    }
  };

  const updateItemStatus = (options: { adItemId: number; creativeId?: number; status: StatusType }) => {
    const { adItemId, creativeId, status } = options;
    if (bidMultiplier.handleUpdateItemStatus(options)) {
      return;
    }
    if (handleDynamicUpdateItemStatus(status)) {
      return;
    }

    if (creativeId) {
      setApprovalStatus(prev =>
        prev.map(adItem => {
          if (adItem.id !== adItemId) return adItem;

          return {
            ...adItem,
            creativeMapping: adItem.creativeMapping?.map(creative =>
              creative.id === creativeId ? { ...creative, status } : creative,
            ),
          };
        }),
      );
    } else if (adItemId) {
      setApprovalStatus(prev =>
        prev.map(prevItem => ({
          ...prevItem,
          ...(prevItem.id === adItemId && {
            status,
          }),
        })),
      );
    }
  };

  const isAdItemActionable = (item: ChangeRequestItemMapping) => {
    if (isArchived) {
      return false;
    }
    if (isBidMultiplierCR) {
      return bidMultiplier.isAdItemActionable(item);
    }
    if (isDynamicApproval) {
      return isDynamicAdItemActionable(item);
    }
    return item.status === StatusType.Pending;
  };

  const isCreativeActionable = (item: CreativeMapping) => {
    if (isArchived) {
      return false;
    }
    if (isBidMultiplierCR) {
      return bidMultiplier.isCreativeActionable(item);
    }
    if (isDynamicApproval) {
      return isDynamicCreativeActionable();
    }
    return item.status === StatusType.Pending;
  };

  const isAdItemInStatus = (item: ChangeRequestItemMapping, status: StatusType) => {
    if (isBidMultiplierCR) {
      return bidMultiplier.isAdItemInStatus(item, status);
    }
    if (isDynamicApproval) {
      return isInApprovalStatus(status);
    }
    return approvalStatus.find(approvalItem => approvalItem.id === item.id)?.status === status;
  };

  const areAllAdItemInStatus = (status: StatusType) => {
    if (isBidMultiplierCR) {
      return bidMultiplier.areAllAdItemInStatus(status);
    }
    return approvalStatus.every(item => item.status === status);
  };

  const isCreativeInStatus = (item: CreativeMapping, adItemId: number, status: StatusType) => {
    if (isBidMultiplierCR) {
      return bidMultiplier.isCreativeInStatus(item, adItemId, status);
    }
    if (isDynamicApproval) {
      return isInApprovalStatus(status);
    }
    const approvalCreatives = approvalStatus.find(approvalItem => approvalItem.id === adItemId);
    return approvalCreatives?.creativeMapping?.find(approvalItem => approvalItem.id === item.id)?.status === status;
  };

  const areAllCreativeInStatus = (adItemId: number, status: StatusType) => {
    if (isBidMultiplierCR) {
      return bidMultiplier.areAllCreativeInStatus(adItemId, status);
    }
    const approvalCreatives = approvalStatus.find(item => item.id === adItemId);
    return approvalCreatives?.creativeMapping?.every(item => item.status === status) ?? false;
  };

  const generatePayloadRequest = (comment?: string) => {
    if (isDynamicApproval && changeRequest) {
      const metadata = changeRequest.metadata as { adItemId?: number; creativeId?: number } | null | undefined;
      const bidMultiplierPayload = bidMultiplier.getDynamicSubmitPayload();
      const adItemIdValue = bidMultiplierPayload?.adItemIdValue ?? metadata?.adItemId;
      const creativeIdValue = metadata?.creativeId;

      onSubmit({
        type: 'dynamic',
        input: {
          id: changeRequest.id,
          approve: bidMultiplierPayload?.approve ?? getApproveForSubmit(),
          adItemId: adItemIdValue != null ? String(adItemIdValue) : undefined,
          creativeId: creativeIdValue != null ? String(creativeIdValue) : undefined,
          ...(bidMultiplierPayload?.leafApprovals?.length ? { leafApprovals: bidMultiplierPayload.leafApprovals } : {}),
          ...(bidMultiplierPayload?.creativeMultiplierApprovalInput?.length
            ? { creativeMultiplierApprovalInput: bidMultiplierPayload.creativeMultiplierApprovalInput }
            : {}),
          ...(!!comment && { comment }),
        },
      });
      return;
    }
    onSubmit({
      type: 'normal',
      input: {
        adItemMapping: approvalStatus,
        campaignId: changeRequest?.campaignId as string,
        campaignName: changeRequest?.campaignName as string,
        campaignStatus: overallStatus,
        ...(!!comment && { comment }),
      },
    });
  };

  const handleSubmitChangeRequest = () => {
    let commentText = '';
    showDialog({
      icon: CopyIcon,
      title: 'Leave a Comment (Optional)',
      description: (
        <div className={styles.container}>
          <Typography variant="body-regular">The comment will be sent to the Advertiser.</Typography>
          <CarterTextArea
            rows={6}
            placeholder="Comment to Notify ......"
            onChange={({ target }) => {
              commentText = target.value;
            }}
          />
        </div>
      ),
      confirmButtonProps: {
        label: 'Leave a Comment',
        onClick: () => generatePayloadRequest(commentText),
      },
      onClose: closeDialog,
      rejectButtonProps: {
        label: 'Skip',
        onClick: () => generatePayloadRequest(),
        'data-testid': 'approval-skip-comment-button',
      },
    });
  };

  return (
    <ChangeRequestDetailsContext.Provider
      value={{
        approvalStatus,
        adItemMapping,
        expandedAdItems,
        overallStatus,
        originalRequest: changeRequest,
        isDynamicApproval,
        isBidMultiplierChangeRequest: isBidMultiplierCR,
        isArchived,
        isSubmitDisabled,
        isComparisonLoading,
        comparisonFields,
        getItemUpdatedFields,
        toggleAdItemExpansionState,
        updateAllItemStatus,
        updateItemStatus,
        isAdItemActionable,
        isCreativeActionable,
        isAdItemInStatus,
        areAllAdItemInStatus,
        isCreativeInStatus,
        areAllCreativeInStatus,
        getBidMultiplierRowsForAdItem: bidMultiplier.getBidMultiplierRowsForAdItem,
        getCreativeLevelBidMultiplierChangesForAdItem: bidMultiplier.getCreativeLevelBidMultiplierChangesForAdItem,
        getCreativeLevelBidMultiplierChangeForCreative: bidMultiplier.getCreativeLevelBidMultiplierChangeForCreative,
        updateLeafApproval: bidMultiplier.updateLeafApproval,
        isLeafInStatus: bidMultiplier.isLeafInStatus,
        handleSubmitChangeRequest,
        getChangedKeys,
      }}
    >
      {props.children}
    </ChangeRequestDetailsContext.Provider>
  );
};

export default ChangeRequestDetailsProvider;
