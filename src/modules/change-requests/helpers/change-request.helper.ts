import { carterColors } from 'shyftlabs-dsl';
import {
  AdItemKeyValues,
  ChangeRequest,
  ChangeRequestType,
  Maybe,
  StatusType,
  TargetingSourceType,
  ValueTargetingSourceResponse,
} from 'types';
import {
  isBidMultiplierChangeRequest,
  parseAdItemTargetingMultiplierMapping,
} from './bid-multiplier-change-request.helper';

export type ChangeRequestCreativeMapping = {
  id: number;
  name: string;
  status: StatusType;
};

export type ChangeRequestItemMapping = {
  id: number;
  name: string;
  status: StatusType;
  creativeMapping?: Array<ChangeRequestCreativeMapping>;
};

export const getChangeRequestAdItemMapping = (
  changeRequest?: Maybe<ChangeRequest>,
): Array<ChangeRequestItemMapping> | undefined => {
  if (!changeRequest) {
    return undefined;
  }

  const isDynamicApproval = changeRequest.type === ChangeRequestType.ActiveUnderReview;
  const isArchived = isDynamicApproval ? !!changeRequest.underReviewApproved : changeRequest.archived ?? false;

  if (isArchived) {
    return (changeRequest.initialAdItemMapping ?? undefined) as Array<ChangeRequestItemMapping> | undefined;
  }

  if (isBidMultiplierChangeRequest(changeRequest)) {
    return parseAdItemTargetingMultiplierMapping(changeRequest.adItemTargetingMultiplierMapping).map(item => ({
      id: Number(item.adItemId),
      name: item.adItemName ?? '',
      status: (item.adItemStatus as StatusType) ?? StatusType.Pending,
      creativeMapping: item.creativeTargetingMultiplierMapping
        ?.filter(item => item.newBidMultiplier != null || item.newBidMultiplier !== item.oldBidMultiplier)
        .map(creative => ({
          id: Number(creative.creativeId),
          name: creative.creativeName ?? `Creative ${creative.creativeId}`,
          status: (creative.creativeStatus as StatusType) ?? StatusType.Pending,
        })),
    }));
  }

  return (changeRequest.adItemMapping ?? undefined) as Array<ChangeRequestItemMapping> | undefined;
};

type AnnotatedKeywordChip = {
  label: string;
  targetingSourceType: TargetingSourceType;
  added?: true;
  removed?: true;
};

type AnnotatedPageCategoryChip = {
  id: string;
  name: string;
  targetingSourceType: TargetingSourceType;
  added?: true;
  removed?: true;
};

type AnnotatedValue = { label: Maybe<string>; removed?: boolean };

type AnnotatedAdItemKeyValues = Omit<AdItemKeyValues, 'values'> & {
  values?: AnnotatedValue[];
  removed?: boolean;
  added?: boolean;
};

/**
 * Deeply compares two objects and returns true if any values are different
 * @param original The original object
 * @param updated The updated object to compare against
 * @returns boolean indicating if any values have changed
 */
export const isItemChanged = (original: any, updated: any): boolean => {
  if (!original || !updated) return false;

  // Get all unique keys from both objects
  const allKeys = Array.from(new Set([...Object.keys(original), ...Object.keys(updated)]));

  for (const key of allKeys) {
    const originalValue = original[key];
    const updatedValue = updated[key];

    // Handle arrays
    if (Array.isArray(originalValue) && Array.isArray(updatedValue)) {
      if (originalValue.length !== updatedValue.length) return true;

      // For arrays of objects, we need to compare each item
      if (originalValue.length > 0 && typeof originalValue[0] === 'object') {
        const originalIds = Array.from(new Set(originalValue.map(item => item.id)));
        const updatedIds = Array.from(new Set(updatedValue.map(item => item.id)));

        if (originalIds.length !== updatedIds.length) return true;

        // Check if any IDs are different
        for (const id of originalIds) {
          if (!updatedIds.includes(id)) return true;
        }
      } else {
        // For simple arrays, compare values
        if (!originalValue.every((val: any, index: number) => val === updatedValue[index])) {
          return true;
        }
      }
      continue;
    }

    // Handle nested objects
    if (
      typeof originalValue === 'object' &&
      originalValue !== null &&
      typeof updatedValue === 'object' &&
      updatedValue !== null
    ) {
      if (isItemChanged(originalValue, updatedValue)) return true;
      continue;
    }

    // Handle primitive values
    if (originalValue !== updatedValue) {
      return true;
    }
  }

  return false;
};

export const AD_ITEM_CHANGE_KEYS = {
  configurationKeys: [
    'name',
    'startDate',
    'endDate',
    'priority',
    'pageType',
    'adSize',
    'pacingWeight',
    'isConquest',
    'isFreqCapEnabled',
    'freqCapPerUser',
    'adSlotIds',
    'platformIds',
    'placementIds',
    'customId',
  ],
  budgetKeys: [
    'walletName',
    'budgetType',
    'totalBudget',
    'goalType',
    'bidType',
    'perDayBudget',
    'maxBidAmount',
    'goalTarget',
    'dailyUpperLimitAmount',
  ],
  targetingKeys: [
    'autoUpdatePageCategories',
    'autoUpdateKeywords',
    'pageCategories',
    'pageCategoriesExact',
    'demographics',
    'cohortList',
    'keyValues',
    'keywords',
    'keywordType',
    'excludeKeywordType',
    'excludedKeywords',
  ],
};

export const CREATIVE_CHANGE_KEYS = {
  configurationKeys: [
    'name',
    'startDate',
    'endDate',
    'matchDates',
    'alternateText',
    'templateId',
    'variable',
    'adSize',
    'clickThroughUrl',
    'productIdList',
    'contentUrl',
    'impressionUrl',
    'clickUrl',
    'conversionUrl',
    'htmlContent',
    'subtitleUrl',
  ],
  targetingKeys: [
    'autoUpdatePageCategories',
    'autoUpdateKeywords',
    'pageCategories',
    'pageCategoriesExact',
    'keywordType',
    'keywords',
    'excludeKeywordType',
    'excludedKeywords',
  ],
  companionKeys: [
    'companionAdType',
    'alternateText',
    'clickThroughUrl',
    'contentUrl',
    'variable',
    'htmlContent',
    'templateContent',
    'templateId',
    'templateName',
    'productIdList',
    'adSize',
    'conversionUrl',
    'impressionUrl',
    'clickUrl',
  ],
};

type DiffParams<T> = {
  original: T[];
  updated?: T[];
  key?: keyof T;
  shouldConsiderUpdate: boolean;
};

type AnnotatedPrimitive<T extends string | number> = {
  label: T;
  added?: true;
  removed?: true;
};

type AnnotatedObject<T extends object> = T & {
  added?: true;
  removed?: true;
};

// Overloads for better type inference
export function annotateApprovalChanges<T extends object>(params: DiffParams<T>): Array<AnnotatedObject<T>>;
export function annotateApprovalChanges<T extends string | number>(params: DiffParams<T>): Array<AnnotatedPrimitive<T>>;
export function annotateApprovalChanges<T extends object | string | number>({
  original,
  updated,
  key,
  shouldConsiderUpdate,
}: DiffParams<T>) {
  if (key) {
    return annotateObjectArrayChanges(
      original as object[],
      updated as object[] | undefined,
      key as string,
      shouldConsiderUpdate,
    ) as any;
  } else {
    return annotatePrimitiveArrayChanges(
      original as (string | number)[],
      updated as (string | number)[] | undefined,
      shouldConsiderUpdate,
    ) as any;
  }
}

function annotateObjectArrayChanges<T extends object>(
  original: T[],
  updated: T[] | undefined,
  key: string,
  shouldConsiderUpdate: boolean,
): Array<AnnotatedObject<T>> {
  const originalMap = new Map(original.map(item => [(item as any)[key], item]));
  const updatedMap = new Map((updated ?? []).map(item => [(item as any)[key], item]));
  const result: Array<AnnotatedObject<T>> = [];

  // Process original items first to preserve order
  original.forEach(item => {
    const id = (item as any)[key];
    if (!updatedMap.has(id)) {
      // Item removed
      result.push({
        ...item,
        removed: shouldConsiderUpdate ? true : undefined,
      });
    } else {
      // Item unchanged
      result.push(item);
    }
  });

  // Process added items (preserve their order in updated)
  (updated ?? []).forEach(item => {
    const id = (item as any)[key];
    if (!originalMap.has(id)) {
      result.push({
        ...item,
        added: true,
      });
    }
  });

  return result;
}

function annotatePrimitiveArrayChanges<T extends string | number>(
  original: T[],
  updated: T[] | undefined,
  shouldConsiderUpdate: boolean,
): Array<AnnotatedPrimitive<T>> {
  const originalSet = new Set(original);
  const updatedSet = new Set(updated ?? []);
  const result: AnnotatedPrimitive<T>[] = [];

  // Preserve original order
  original.forEach(value => {
    result.push({
      label: value,
      removed: updatedSet.has(value) ? undefined : shouldConsiderUpdate ? true : undefined,
    });
  });

  // Add new values (preserve their order in updated)
  (updated ?? []).forEach(value => {
    if (!originalSet.has(value)) {
      result.push({
        label: value,
        added: true,
      });
    }
  });

  return result;
}

const UPDATED_VALUE_TARGETING_FIELD_KEYS = {
  broad: { response: 'pageCategoriesResponse', input: 'pageCategoriesInput' },
  exact: { response: 'pageCategoriesExactResponse', input: 'pageCategoriesExactInput' },
  included: { response: 'keywordsResponse', input: 'keywordsInput' },
  excluded: { response: 'excludedKeywordsResponse', input: 'excludedKeywordsInput' },
} as const;

type UpdatedValueTargetingFieldKind = keyof typeof UPDATED_VALUE_TARGETING_FIELD_KEYS;

export const getUpdatedValueTargetingResponses = (
  updatedFields: Record<string, unknown> | undefined,
  kind: UpdatedValueTargetingFieldKind,
): ValueTargetingSourceResponse[] | undefined => {
  if (!updatedFields) {
    return undefined;
  }
  const { response: responseKey, input: inputKey } = UPDATED_VALUE_TARGETING_FIELD_KEYS[kind];

  const fromResponse = updatedFields[responseKey] as ValueTargetingSourceResponse[] | undefined;
  if (fromResponse != null) {
    return fromResponse;
  }

  const fromInput = updatedFields[inputKey] as
    | Array<{ value: string; targetingSourceType: TargetingSourceType }>
    | undefined;
  if (fromInput != null) {
    return fromInput.map(row => ({ value: row.value, targetingSourceType: row.targetingSourceType }));
  }

  return undefined;
};

/** Keys must match {@link ValueTargetingSourceResponse.value} (same id as page category mapping rows). */
export const buildPageCategoryMetaBySourceId = (
  ...sources: Array<Array<{ id?: string; name?: string }> | undefined | null>
): Map<string, { id: string; name: string }> => {
  const map = new Map<string, { id: string; name: string }>();
  for (const rows of sources) {
    for (const row of rows ?? []) {
      if (row?.id != null) {
        const id = String(row.id);
        map.set(id, { id, name: String(row.name ?? '') });
      }
    }
  }
  return map;
};

export const annotateKeywordTargetingApprovalChanges = ({
  original,
  updated,
  shouldConsiderUpdate,
}: {
  original: ValueTargetingSourceResponse[];
  updated?: ValueTargetingSourceResponse[];
  shouldConsiderUpdate: boolean;
}): AnnotatedKeywordChip[] => {
  const annotated = annotateApprovalChanges({
    original,
    updated,
    key: 'value',
    shouldConsiderUpdate,
  }) as Array<ValueTargetingSourceResponse & { added?: true; removed?: true }>;

  return annotated.map(item => ({
    label: item.value,
    targetingSourceType: item.targetingSourceType,
    added: item.added,
    removed: item.removed,
  }));
};

export const annotatePageCategoryTargetingApprovalChanges = ({
  original,
  updated,
  shouldConsiderUpdate,
  categoryMetaBySourceId,
}: {
  original: ValueTargetingSourceResponse[];
  updated?: ValueTargetingSourceResponse[];
  shouldConsiderUpdate: boolean;
  categoryMetaBySourceId: Map<string, { id: string; name: string }>;
}): AnnotatedPageCategoryChip[] => {
  const chips = annotateKeywordTargetingApprovalChanges({ original, updated, shouldConsiderUpdate });
  return chips.map(item => {
    const valueKey = String(item.label);
    const meta = categoryMetaBySourceId.get(valueKey);
    return {
      id: valueKey,
      name: meta?.name ?? valueKey,
      targetingSourceType: item.targetingSourceType,
      added: item.added,
      removed: item.removed,
    };
  });
};

export const annotateKeyValuesApprovalChanges = ({
  original,
  updated,
  shouldConsiderUpdate,
}: {
  original: AdItemKeyValues[];
  updated?: AdItemKeyValues[];
  shouldConsiderUpdate: boolean;
}): AnnotatedAdItemKeyValues[] => {
  const originalMap = new Map(original.map(item => [item.name, item]));
  const updatedMap = new Map((updated ?? []).map(item => [item.name, item]));
  const result: AnnotatedAdItemKeyValues[] = [];

  // Process original entries
  original.forEach(item => {
    const updatedItem = updatedMap.get(item.name);
    const valuesDiff = annotateApprovalChanges({
      original: item.values ?? [],
      updated: (updatedItem?.values as any[]) ?? [],
      shouldConsiderUpdate,
    });

    if (updatedItem) {
      result.push({
        ...updatedItem,
        values: valuesDiff,
      });
    } else {
      result.push({
        ...item,
        removed: shouldConsiderUpdate ? true : undefined,
        values: valuesDiff,
      });
    }
  });

  // Process added entries
  (updated ?? []).forEach(item => {
    if (!originalMap.has(item.name)) {
      const valuesDiff = annotateApprovalChanges({
        original: [],
        updated: (item.values as any) ?? [],
        shouldConsiderUpdate,
      });
      result.push({
        ...item,
        added: true,
        values: valuesDiff,
      });
    }
  });

  return result;
};

export const getChipsStyleForDynamicChanges = <T>(
  item: Partial<{ label: T; added: boolean; removed: boolean }>,
): React.CSSProperties => {
  return item.added
    ? {
        color: carterColors['green-700'],
        backgroundColor: carterColors['green-200'],
      }
    : item.removed
    ? {
        textDecorationLine: 'line-through',
        color: carterColors['red-500'],
        backgroundColor: carterColors['red-200'],
      }
    : {};
};
