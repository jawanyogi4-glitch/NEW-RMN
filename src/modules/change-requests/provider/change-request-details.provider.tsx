import { createContext, PropsWithChildren, useMemo, useState } from 'react';
import { CarterCheckbox, CarterTextArea, Typography } from 'shyftlabs-dsl';
import {
  AdItemInput,
  ApproveChangeRequestUnderReviewMutationVariables,
  ChangeRequest,
  ChangeRequestInput,
  ChangeRequestType,
  CreativeInput,
  Maybe,
  ProductMapping,
  StatusType,
} from 'types';
import { get, isEqual, isNil, keys, omit, pick, sortBy, union } from 'lodash';
import { CopyIcon } from '@/lib/icons';
import { closeDialog, showDialog } from '@/redux/actions';
import { DATE_FORMAT } from '@/common/constants';
import DateTimeParser from '@/lib/date-time-parser';
import styles from './change-request-details-provider.module.scss';

export interface ChangeRequestItemMapping {
  id: number;
  name: string;
  status: StatusType;
  creativeMapping?: Array<CreativeMapping>;
}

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
  approvalStatus?: Array<ChangeRequestItemMapping>;
  expandedAdItems: Array<string>;
  isDynamicApproval: boolean;
  isArchived: boolean;
  isSubmitDisabled: boolean;
  overallStatus?: string;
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
  handleSubmitChangeRequest: () => void;
};

type ExpandAction = { type: 'all' } | { type: 'toggle'; id: string };

type ChangeRequestDetailsProviderType = {
  changeRequest?: Maybe<ChangeRequest>;
  onSubmit: (changeRequest: CombinedChangeRequestSubmitType) => Promise<void>;
};

export const ChangeRequestDetailsContext = createContext<ChangeRequestContextType>({
  isDynamicApproval: false,
  isArchived: false,
  isSubmitDisabled: false,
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
  handleSubmitChangeRequest: () => {},
  getChangedKeys: () => [],
});

const TARGETING_FIELD_VALUE_SOURCES: Record<string, { change: string[]; original: string[] }> = {
  pageCategories: {
    change: ['pageCategoriesInput', 'pageCategories'],
    original: ['pageCategoriesResponse', 'pageCategories'],
  },
  pageCategoriesExact: {
    change: ['pageCategoriesExactInput', 'pageCategoriesExact'],
    original: ['pageCategoriesExactResponse', 'pageCategoriesExact'],
  },
  keywords: {
    change: ['keywordsInput', 'keywords'],
    original: ['keywordsResponse', 'keywords'],
  },
  excludedKeywords: {
    change: ['excludedKeywordsInput', 'excludedKeywords'],
    original: ['excludedKeywordsResponse', 'excludedKeywords'],
  },
};

const resolveCanonicalTargetingKey = (k: string) => {
  for (const [canonical, { change, original }] of Object.entries(TARGETING_FIELD_VALUE_SOURCES)) {
    if (change.includes(k) || original.includes(k)) {
      return canonical;
    }
  }
  return k;
};

const getFieldFromSources = (obj: any, sourceKeys: string[]) => {
  for (const k of sourceKeys) {
    const v = get(obj, k);
    if (v !== undefined) {
      return v;
    }
  }
  return undefined;
};

const ChangeRequestDetailsProvider: React.FC<PropsWithChildren<ChangeRequestDetailsProviderType>> = props => {
  const { changeRequest, onSubmit } = props;

  const [approvalStatus, setApprovalStatus] = useState<Array<ChangeRequestItemMapping>>(
    changeRequest?.adItemMapping ?? [],
  );

  const [expandedAdItems, setExpandedAdItems] = useState<Array<string>>(
    Number(changeRequest?.adItemMapping?.length) > 0 ? [changeRequest?.adItemMapping[0].id] : [],
  );

  const [dynamicChangeApprovalStatus, setDynamicChangeApprovalStatus] = useState<'approved' | 'rejected'>();

  const isDynamicApproval = changeRequest?.type === ChangeRequestType.ActiveUnderReview;
  const isArchived = isDynamicApproval ? !!changeRequest?.underReviewApproved : changeRequest?.archived ?? false;

  const isSubmitDisabled = useMemo(() => {
    if (isDynamicApproval) {
      return !dynamicChangeApprovalStatus;
    }
    return isEqual(approvalStatus, changeRequest?.adItemMapping);
  }, [approvalStatus, isDynamicApproval, dynamicChangeApprovalStatus]);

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
        const isExpanded = prev.length === changeRequest?.adItemMapping.length;
        return isExpanded ? [] : changeRequest?.adItemMapping.map(item => item.id as string) ?? [];
      });
    } else {
      setExpandedAdItems(prev => {
        const isExpanded = prev.includes(action.id);
        return isExpanded ? prev.filter(id => id !== action.id) : [...prev, action.id];
      });
    }
  };

  const isPreviousAdItemStatusPending = (adItemId: number) =>
    changeRequest?.adItemMapping.find(item => item.id === adItemId).status === StatusType.Pending;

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
    if (isDynamicApproval) {
      setDynamicChangeApprovalStatus(status === StatusType.Active ? 'approved' : 'rejected');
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
    if (isDynamicApproval) {
      if (Number(item.creativeMapping?.length) > 0) {
        return false;
      }
      return !!changeRequest.underReview;
    }
    return item.status === StatusType.Pending;
  };

  const isCreativeActionable = (item: CreativeMapping) => {
    if (isArchived) {
      return false;
    }
    if (isDynamicApproval) {
      return !!changeRequest.underReview;
    }
    return item.status === StatusType.Pending;
  };

  const isAdItemInStatus = (item: ChangeRequestItemMapping, status: StatusType) => {
    if (isDynamicApproval) {
      return status === StatusType.Active
        ? dynamicChangeApprovalStatus === 'approved'
        : dynamicChangeApprovalStatus === 'rejected';
    }
    return approvalStatus.find(approvalItem => approvalItem.id === item.id)?.status === status;
  };

  const areAllAdItemInStatus = (status: StatusType) => {
    return approvalStatus.every(item => item.status === status);
  };

  const isCreativeInStatus = (item: CreativeMapping, adItemId: number, status: StatusType) => {
    if (isDynamicApproval) {
      return status === StatusType.Active
        ? dynamicChangeApprovalStatus === 'approved'
        : dynamicChangeApprovalStatus === 'rejected';
    }
    const approvalCreatives = approvalStatus.find(item => item.id === adItemId);
    return approvalCreatives?.creativeMapping?.find(approvalItem => approvalItem.id === item.id)?.status === status;
  };

  const areAllCreativeInStatus = (adItemId: number, status: StatusType) => {
    const approvalCreatives = approvalStatus.find(item => item.id === adItemId);
    return approvalCreatives?.creativeMapping?.every(item => item.status === status) ?? false;
  };

  const getItemUpdatedFields = (itemId: number, type: 'ad-item' | 'creative' | 'companion') => {
    if (isDynamicApproval) {
      const metadata = changeRequest?.metadata;
      if (type === 'ad-item' && itemId === metadata.adItemId) {
        return metadata.adItemInput;
      }
      if (type === 'creative' && itemId === metadata?.creativeId) {
        return metadata?.creativeInput;
      }
      if (type === 'companion' && itemId === metadata?.creativeId) {
        return metadata?.creativeInput?.companionMetadata;
      }
    }
    return undefined;
  };

  const generatePayloadRequest = (comment?: string) => {
    if (isDynamicApproval) {
      const adItemId = changeRequest.metadata?.adItemId;
      const creativeId = changeRequest.metadata?.creativeId;
      onSubmit({
        type: 'dynamic',
        input: {
          id: changeRequest.id,
          approve: dynamicChangeApprovalStatus === 'approved',
          adItemId,
          creativeId,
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

  const isDateLike = (value: any) => {
    return (typeof value === 'string' && DateTimeParser(value).isValid()) || value instanceof Date;
  };

  const normalizeArray = (arr: any): any => {
    return Array.isArray(arr) ? arr.map(String).sort() : arr;
  };

  const getChangedKeys = (itemId: number, type: 'ad-item' | 'creative' | 'companion', originalObj: any): string[] => {
    if (!isDynamicApproval) {
      return [];
    }

    const changeObject = getItemUpdatedFields(itemId, type);

    if (!changeObject) {
      return [];
    }

    const combinedKeys = union(
      keys(changeObject).map(resolveCanonicalTargetingKey),
      keys(originalObj).map(resolveCanonicalTargetingKey),
    );

    const arrayNormalizeKeys = ['adSlotIds', 'placementIds', 'platformIds', 'productIdList', 'cohortList'];

    const arrayOfObjectNormalizeKeys = {
      pageCategories: ['value'],
      pageCategoriesExact: ['value'],
      keywords: ['value'],
      excludedKeywords: ['value'],
    };

    const singularNormalizeKeys = ['walletId', 'sharedWalletId', 'templateId'];

    return combinedKeys.filter(key => {
      const sources = TARGETING_FIELD_VALUE_SOURCES[key];
      const valA = sources ? getFieldFromSources(changeObject, sources.change) : get(changeObject, key);
      const valB = sources ? getFieldFromSources(originalObj, sources.original) : get(originalObj, key);

      // consider null/undefined as equal
      if (isNil(valA) && isNil(valB)) return false;

      // If both are date-like, compare normalized form
      if (isDateLike(valA) && isDateLike(valB)) {
        return (
          DateTimeParser(valA).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM) !==
          DateTimeParser(valB).format(DATE_FORMAT.MMM_DD_YYYY_HH_MM)
        );
      }

      if (key === 'variable') {
        const keysToCompare = ['key', 'name', 'value', 'placeholder'];
        return !isEqual(
          (valA ?? []).map((obj: any) => pick(obj, keysToCompare))?.sort((a: any, b: any) => a.key - b.key),
          (valB ?? []).map((obj: any) => pick(obj, keysToCompare))?.sort((a: any, b: any) => a.key - b.key),
        );
      }

      if (key === 'demographics') {
        const keysToCompare = ['country', 'state', 'city'];
        return !isEqual(
          (valA ?? []).map((obj: any) => pick(obj, keysToCompare)),
          (valB ?? []).map((obj: any) => pick(obj, keysToCompare)),
        );
      }

      // keyValues: ignore __typename during comparison
      if (key === 'keyValues') {
        return !isEqual(
          (valA ?? []).map((obj: any) => omit(obj, ['__typename'])),
          (valB ?? []).map((obj: any) => omit(obj, ['__typename'])),
        );
      }

      if (arrayOfObjectNormalizeKeys[key as keyof typeof arrayOfObjectNormalizeKeys]) {
        const keysToCompare = arrayOfObjectNormalizeKeys[key as keyof typeof arrayOfObjectNormalizeKeys];
        const formattedValA = sortBy(
          (valA ?? []).map((obj: any) => pick(obj, keysToCompare)),
          keysToCompare,
        );
        const formattedValB = sortBy(
          (valB ?? []).map((obj: any) => pick(obj, keysToCompare)),
          keysToCompare,
        );
        return !isEqual(formattedValA, formattedValB);
      }

      // when both are array but with different types - numeric/string
      if (arrayNormalizeKeys.includes(key)) {
        return !isEqual(normalizeArray(valA), normalizeArray(valB));
      }

      if (singularNormalizeKeys.includes(key)) {
        return Number(valA) !== Number(valB);
      }

      return !isEqual(valA, valB);
    });
  };

  return (
    <ChangeRequestDetailsContext.Provider
      value={{
        approvalStatus,
        expandedAdItems,
        overallStatus,
        originalRequest: changeRequest,
        isDynamicApproval,
        isArchived,
        isSubmitDisabled,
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
        handleSubmitChangeRequest,
        getChangedKeys,
      }}
    >
      {props.children}
    </ChangeRequestDetailsContext.Provider>
  );
};

export default ChangeRequestDetailsProvider;
