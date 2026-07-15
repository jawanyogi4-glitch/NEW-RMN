import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { get, isEqual, isNil, keys, omit, pick, sortBy, union } from 'lodash';
import {
  AdItemInput,
  ChangeRequest,
  ChangeRequestEntityType,
  ChangeRequestType,
  CreativeInput,
  Maybe,
  ProductMapping,
  StatusType,
} from 'types';
import { DATE_FORMAT } from '@/common/constants';
import DateTimeParser from '@/lib/date-time-parser';
import ChangeRequestService from '@/services/change-request/change-request.service';
import {
  AD_ITEM_COMPARISON_FIELDS,
  buildCompanionUpdatedFieldsFromComparison,
  buildMetadataShapeFromComparison,
  CREATIVE_COMPARISON_FIELDS,
  getChangedFieldKeys,
  getCompanionChangedKeys,
  parseComparisonFields,
  getComparisonEntityMeta,
} from './change-request-comparison.helper';
import { ChangeRequestItemMapping } from './change-request.helper';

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

const ARRAY_NORMALIZE_KEYS = ['adSlotIds', 'placementIds', 'platformIds', 'productIdList', 'cohortList'];

const ARRAY_OF_OBJECT_NORMALIZE_KEYS = {
  pageCategories: ['value'],
  pageCategoriesExact: ['value'],
  keywords: ['value'],
  excludedKeywords: ['value'],
};

const SINGULAR_NORMALIZE_KEYS = ['walletId', 'sharedWalletId', 'templateId'];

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

type ReturnTypeByType<T extends 'ad-item' | 'creative'> = T extends 'ad-item'
  ? AdItemMetaData
  : T extends 'creative'
  ? CreativeMetaData
  : never;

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

const isDateLike = (value: any) =>
  (typeof value === 'string' && DateTimeParser(value).isValid()) || value instanceof Date;

const normalizeArray = (arr: any) => (Array.isArray(arr) ? arr.map(String).sort() : arr);

const useDynamicChangeRequest = (changeRequest?: Maybe<ChangeRequest>, isBidMultiplierCR = false) => {
  const changeRequestService = useMemo(() => new ChangeRequestService(), []);

  const [dynamicChangeApprovalStatus, setDynamicChangeApprovalStatus] = useState<'approved' | 'rejected'>();

  const isDynamicApproval = changeRequest?.type === ChangeRequestType.ActiveUnderReview;
  const isArchived = isDynamicApproval ? !!changeRequest?.underReviewApproved : changeRequest?.archived ?? false;

  const { entityType: comparisonEntityType, entityId: comparisonEntityId } = getComparisonEntityMeta(
    changeRequest?.metadata,
  );

  const shouldFetchComparison =
    isDynamicApproval && !isBidMultiplierCR && !isArchived && !!changeRequest?.id && !!comparisonEntityType;

  const comparisonFieldsList = useMemo(() => {
    switch (comparisonEntityType) {
      case ChangeRequestEntityType.AdItem:
        return AD_ITEM_COMPARISON_FIELDS;
      case ChangeRequestEntityType.Creative:
        return CREATIVE_COMPARISON_FIELDS;
      default:
        return [];
    }
  }, [comparisonEntityType]);

  const { data: comparisonResponse, isLoading: isComparisonLoading } = useSWR(
    shouldFetchComparison
      ? {
          key: 'change-request-comparison',
          changeRequestId: changeRequest?.id,
          entityType: comparisonEntityType,
          fields: comparisonFieldsList as Array<string>,
        }
      : null,
    payload =>
      changeRequestService.getChangeRequestComparison({
        changeRequestId: payload.changeRequestId,
        entityType: payload.entityType,
        fields: payload.fields,
      }),
  );

  const comparisonFields = parseComparisonFields(comparisonResponse?.changeRequestComparison.fields);

  useEffect(() => {
    setDynamicChangeApprovalStatus(undefined);
  }, [changeRequest?.id]);

  const getItemUpdatedFields = (itemId: number, type: 'ad-item' | 'creative' | 'companion') => {
    if (!isDynamicApproval || isBidMultiplierCR || isArchived) {
      return undefined;
    }

    if (comparisonEntityId === itemId && comparisonFields) {
      if (type === 'companion') {
        return buildCompanionUpdatedFieldsFromComparison(comparisonFields) as ReturnTypeByType<'creative'>;
      }
      if (type === 'ad-item') {
        return buildMetadataShapeFromComparison(comparisonFields, 'ad-item') as ReturnTypeByType<'ad-item'>;
      }
      if (type === 'creative') {
        return buildMetadataShapeFromComparison(comparisonFields, 'creative') as ReturnTypeByType<'creative'>;
      }
    }

    const metadata = changeRequest?.metadata;

    if (!metadata) {
      return undefined;
    }

    if (type === 'ad-item' && itemId === Number(metadata.adItemId)) {
      return metadata.adItemInput;
    }
    if (type === 'creative' && itemId === Number(metadata.creativeId)) {
      return metadata.creativeInput;
    }
    if (type === 'companion' && itemId === Number(metadata.creativeId)) {
      return metadata.creativeInput?.companionMetadata;
    }

    return undefined;
  };

  const getChangedKeys = (itemId: number, type: 'ad-item' | 'creative' | 'companion', originalObj: any): string[] => {
    if (!isDynamicApproval || itemId !== comparisonEntityId) {
      return [];
    }

    if (comparisonFields && shouldFetchComparison) {
      if (type === 'companion') {
        return getCompanionChangedKeys(comparisonFields);
      }
      return getChangedFieldKeys(comparisonFields);
    }

    // Deprecated Logic - To be removed after migration to comparison API
    const changeObject = getItemUpdatedFields(itemId, type);

    if (!changeObject) {
      return [];
    }

    const combinedKeys = union(
      keys(changeObject).map(resolveCanonicalTargetingKey),
      keys(originalObj).map(resolveCanonicalTargetingKey),
    );

    return combinedKeys.filter(key => {
      const sources = TARGETING_FIELD_VALUE_SOURCES[key];
      const valA = sources ? getFieldFromSources(changeObject, sources.change) : get(changeObject, key);
      const valB = sources ? getFieldFromSources(originalObj, sources.original) : get(originalObj, key);

      if (isNil(valA) && isNil(valB)) return false;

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

      if (key === 'keyValues') {
        return !isEqual(
          (valA ?? []).map((obj: any) => omit(obj, ['__typename'])),
          (valB ?? []).map((obj: any) => omit(obj, ['__typename'])),
        );
      }

      if (ARRAY_OF_OBJECT_NORMALIZE_KEYS[key as keyof typeof ARRAY_OF_OBJECT_NORMALIZE_KEYS]) {
        const keysToCompare = ARRAY_OF_OBJECT_NORMALIZE_KEYS[key as keyof typeof ARRAY_OF_OBJECT_NORMALIZE_KEYS];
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

      if (ARRAY_NORMALIZE_KEYS.includes(key)) {
        return !isEqual(normalizeArray(valA), normalizeArray(valB));
      }

      if (SINGULAR_NORMALIZE_KEYS.includes(key)) {
        return Number(valA) !== Number(valB);
      }

      return !isEqual(valA, valB);
    });
  };

  const handleUpdateItemStatus = (status: StatusType) => {
    if (!isDynamicApproval || isBidMultiplierCR) return false;
    setDynamicChangeApprovalStatus(status === StatusType.Active ? 'approved' : 'rejected');
    return true;
  };

  const isInApprovalStatus = (status: StatusType) =>
    status === StatusType.Active
      ? dynamicChangeApprovalStatus === 'approved'
      : dynamicChangeApprovalStatus === 'rejected';

  const isAdItemActionable = (item: ChangeRequestItemMapping) => {
    if (Number(item.creativeMapping?.length) > 0) {
      return false;
    }
    return !!changeRequest?.underReview;
  };

  const isCreativeActionable = () => !!changeRequest?.underReview;

  let isSubmitDisabled: boolean | undefined;
  if (isDynamicApproval && !isBidMultiplierCR) {
    isSubmitDisabled = !dynamicChangeApprovalStatus;
  }

  const getApproveForSubmit = () => dynamicChangeApprovalStatus === 'approved';

  return {
    isDynamicApproval,
    isArchived,
    isComparisonLoading,
    comparisonFields,
    getItemUpdatedFields,
    getChangedKeys,
    handleUpdateItemStatus,
    isInApprovalStatus,
    isAdItemActionable,
    isCreativeActionable,
    isSubmitDisabled,
    getApproveForSubmit,
  };
};

export default useDynamicChangeRequest;
