import { ChangeRequestEntityType } from 'types';

export type FieldComparisonResult = {
  isChanged: boolean;
  oldValue?: unknown;
  newValue?: unknown;
};

export type ChangeRequestComparisonFields = Record<string, FieldComparisonResult>;

export const AD_ITEM_COMPARISON_FIELDS = [
  'name',
  'startDate',
  'endDate',
  'priority',
  'adSize',
  'pageType',
  'pacingWeight',
  'isConquest',
  'isFreqCapEnabled',
  'freqCapPerUser',
  'customId',
  'totalBudget',
  'perDayBudget',
  'maxBidAmount',
  'goalTarget',
  'dailyUpperLimitAmount',
  'bidType',
  'goalType',
  'budgetType',
  'walletId',
  'walletName',
  'keywords',
  'excludedKeywords',
  'keywordType',
  'excludeKeywordType',
  'pageCategories',
  'pageCategoriesExact',
  'autoUpdatePageCategories',
  'autoUpdateKeywords',
  'demographics',
  'keyValues',
  'adSlotsMapping',
  'placementsMapping',
  'platformsMapping',
  'cohortMapping',
  'pageCategoryMapping',
] as const;

export const CREATIVE_COMPARISON_FIELDS = [
  'name',
  'startDate',
  'endDate',
  'matchDates',
  'adSize',
  'alternateText',
  'templateId',
  'variable',
  'clickThroughUrl',
  'contentUrl',
  'impressionUrl',
  'clickUrl',
  'conversionUrl',
  'htmlContent',
  'keywords',
  'excludedKeywords',
  'keywordType',
  'excludeKeywordType',
  'pageCategories',
  'pageCategoriesExact',
  'autoUpdatePageCategories',
  'autoUpdateKeywords',
  'productMapping',
  'pageCategoryMapping',
  'companion',
  'subtitleUrl',
] as const;

export const COMPANION_SUB_FIELDS = [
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
] as const;

/** Tab-indicator keys aligned to the comparison API field names (dynamic approval only). */
export const AD_ITEM_COMPARISON_CHANGE_KEYS = {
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
    'adSlotsMapping',
    'platformsMapping',
    'placementsMapping',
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
    'cohortMapping',
    'keyValues',
    'keywords',
    'keywordType',
    'excludeKeywordType',
    'excludedKeywords',
  ],
};

export const CREATIVE_COMPARISON_CHANGE_KEYS = {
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
    'contentUrl',
    'impressionUrl',
    'clickUrl',
    'conversionUrl',
    'htmlContent',
    'productMapping',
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
  companionKeys: [...COMPANION_SUB_FIELDS],
};

const TARGETING_INPUT_ALIASES: Record<string, string> = {
  keywords: 'keywordsInput',
  excludedKeywords: 'excludedKeywordsInput',
  pageCategories: 'pageCategoriesInput',
  pageCategoriesExact: 'pageCategoriesExactInput',
};

export const getComparisonEntityMeta = (
  metadata?: {
    adItemId?: number;
    creativeId?: number;
  } | null,
): {
  entityType?: ChangeRequestEntityType;
  entityId?: number;
} => {
  if (metadata?.creativeId !== null) {
    return {
      entityType: ChangeRequestEntityType.Creative,
      entityId: Number(metadata?.creativeId),
    };
  }
  if (metadata?.adItemId !== null) {
    return {
      entityType: ChangeRequestEntityType.AdItem,
      entityId: Number(metadata?.adItemId),
    };
  }
  return {};
};

export const parseComparisonFields = (fields: unknown): ChangeRequestComparisonFields => {
  if (!fields || typeof fields !== 'object') {
    return {};
  }
  return fields as ChangeRequestComparisonFields;
};

export const getChangedFieldKeys = (fields: ChangeRequestComparisonFields): string[] =>
  Object.entries(fields)
    .filter(([, result]) => result.isChanged)
    .map(([key]) => key);

export const getCompanionChangedKeys = (fields: ChangeRequestComparisonFields): string[] => {
  const companion = fields.companion;
  if (!companion?.isChanged || !companion.oldValue || typeof companion.oldValue !== 'object') {
    return [];
  }
  return Object.entries(companion.oldValue as ChangeRequestComparisonFields)
    .filter(([, result]) => result.isChanged)
    .map(([key]) => key);
};

export const buildUpdatedFieldsFromComparison = (fields: ChangeRequestComparisonFields): Record<string, unknown> => {
  const updated: Record<string, unknown> = {};
  Object.entries(fields).forEach(([key, result]) => {
    if (key === 'companion') {
      return;
    }
    if (result.isChanged && result.newValue !== undefined) {
      updated[key] = result.newValue;
    } else {
      updated[key] = result.oldValue;
    }
  });
  return updated;
};

export const buildCompanionUpdatedFieldsFromComparison = (
  fields: ChangeRequestComparisonFields,
): Record<string, unknown> | undefined => {
  const companion = fields.companion;
  if (!companion?.isChanged || !companion.oldValue || typeof companion.oldValue !== 'object') {
    return undefined;
  }

  const subFields = companion.oldValue as ChangeRequestComparisonFields;
  const updated: Record<string, unknown> = {};

  Object.entries(subFields).forEach(([key, result]) => {
    if (result.isChanged) {
      // null newValue means the field was dropped (e.g. companion type switch), not unchanged
      updated[key] = result.newValue != null ? result.newValue : null;
    }
  });

  return Object.keys(updated).length > 0 ? updated : undefined;
};

export const buildMetadataShapeFromComparison = (
  fields: ChangeRequestComparisonFields,
  entityType: 'ad-item' | 'creative',
): Record<string, unknown> => {
  const updated = buildUpdatedFieldsFromComparison(fields);

  Object.entries(TARGETING_INPUT_ALIASES).forEach(([field, alias]) => {
    const result = fields[field];
    if (result?.isChanged && result.newValue !== undefined) {
      updated[alias] = result.newValue;
    } else {
      updated[alias] = result?.oldValue;
    }
  });

  if (entityType === 'creative') {
    const companionUpdated = buildCompanionUpdatedFieldsFromComparison(fields);
    const companion = fields.companion;
    const subFields = companion?.oldValue as ChangeRequestComparisonFields | undefined;
    const companionAdType = subFields?.companionAdType;

    if (companion?.isChanged || companionUpdated) {
      updated.companionAd = true;
    }
    if (companionAdType?.isChanged) {
      updated.companionAdType = companionAdType.newValue != null ? companionAdType.newValue : null;
    }
    if (companionUpdated) {
      updated.companionMetadata = companionUpdated;
    }
  }

  return updated;
};

export const buildCompanionMetadataFromComparison = (
  fields: ChangeRequestComparisonFields,
): Record<string, unknown> | undefined => {
  const companion = fields.companion;
  if (!companion?.oldValue || typeof companion.oldValue !== 'object') {
    return undefined;
  }

  const subFields = companion.oldValue as ChangeRequestComparisonFields;
  const metadata: Record<string, unknown> = {};

  Object.entries(subFields).forEach(([key, result]) => {
    metadata[key] = result.oldValue;
  });

  return metadata;
};
