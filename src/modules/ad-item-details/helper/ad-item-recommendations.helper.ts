import type { GetAdItemRecommendationByIdQuery } from 'types';
import { carterColors } from 'shyftlabs-dsl';
import { AdItem, Maybe } from 'types';
import { toTitleCase } from '@/common/helpers';

export type RecommendationImpact = { min?: number | null; max?: number | null };

export enum RecommendationKey {
  AdSlotIds = 'adSlotIds',
  PlacementIds = 'placementIds',
  Keywords = 'keywords',
  KeywordType = 'keywordType',
  PageCategories = 'pageCategories',
  PageCategoriesExact = 'pageCategoriesExact',
  Message = 'message',
  GoalTarget = 'goalTarget',
}

enum RecommendationPriority {
  High = 'High',
  Low = 'Low',
}

// 2. Define the metadata type
export interface RecommendationMeta {
  key: RecommendationKey;
  caption?: string;
  title?: string;
  priority?: RecommendationPriority;
  description: string;
  backgroundColor?: string;
  color?: string;
  actionable?: boolean;
  impact?: RecommendationImpact;
}

const recommendationMap: Partial<Record<RecommendationKey, Omit<RecommendationMeta, 'key'>>> = {
  [RecommendationKey.AdSlotIds]: {
    caption: 'Ad Placement Opportunities',
    title: 'Expand Targeted Ad Slots',
    priority: RecommendationPriority.High,
    description: 'Show your ads in more slots to increase visibility and reach.',
  },
  [RecommendationKey.PlacementIds]: {
    caption: 'Ad Placement Expansion',
    title: 'Expand Targeted Ad Placements',
    priority: RecommendationPriority.High,
    description: 'Expand your advertising reach on page types with additional placements.',
  },
  [RecommendationKey.Keywords]: {
    caption: 'Ad Targeting Expansion',
    title: 'Expand Targeted Keywords',
    priority: RecommendationPriority.High,
    description: 'Broaden your keyword list to reach out to a wider audience',
  },
  [RecommendationKey.KeywordType]: {
    caption: 'Ad Targeting Expansion',
    title: 'Strict Matching Enabled',
    priority: RecommendationPriority.High,
    description: 'Widen your keyword match settings to target a larger audience',
  },
  [RecommendationKey.PageCategories]: {
    caption: 'Ad Targeting Expansion',
    title: 'Expand Targeted Categories',
    priority: RecommendationPriority.High,
    description: 'Broaden your page categories to reach out to a wider audience',
  },
  [RecommendationKey.PageCategoriesExact]: {
    caption: 'Ad Targeting Expansion',
    title: 'Expand Targeted Categories (Exact)',
    priority: RecommendationPriority.High,
    description: 'Broaden your exact page categories to reach out to a wider audience',
  },
  [RecommendationKey.Message]: {
    caption: 'Ad Item Activity',
    title: 'Performance Stoppage',
    priority: RecommendationPriority.High,
    description: 'Ad has been non performant for (n hours/ n days).',
  },
};

const getColorsForPriority = (priority: RecommendationPriority): Record<'color' | 'backgroundColor', string> => {
  switch (priority) {
    case RecommendationPriority.High:
      return {
        backgroundColor: carterColors['red-200'],
        color: carterColors['red-700'],
      };
    case RecommendationPriority.Low:
      return {
        backgroundColor: carterColors['brand-200'],
        color: carterColors['brand-700'],
      };
    default:
      return {
        backgroundColor: carterColors['brand-200'],
        color: carterColors['brand-700'],
      };
  }
};

export const getRecommendationMetaForAdItem = (
  recommendations?: Record<string, any>,
  impacts?: Partial<Record<RecommendationKey, RecommendationImpact>>,
): RecommendationMeta[] => {
  if (!recommendations) {
    return [];
  }
  return Object.keys(recommendations as any)
    .filter((key): key is RecommendationKey => {
      const value = recommendations[key];
      if (!(key in recommendationMap)) {
        return false;
      }
      if (value === null || value === undefined) {
        return false;
      }
      if (Array.isArray(value) && value.length === 0) {
        return false;
      }
      return true;
    })
    .map(key => {
      const metadata = recommendationMap[key as RecommendationKey];

      const customDescription = key === RecommendationKey.Message ? recommendations[key] : metadata?.description;

      const actionable = key !== RecommendationKey.Message;

      return {
        key,
        ...metadata,
        description: customDescription,
        actionable,
        ...(metadata?.priority && getColorsForPriority(metadata.priority)),
        ...(impacts?.[key] && { impact: impacts[key] }),
      };
    });
};

/** Normalize getAdItemRecommendationById API response to the shape expected by getRecommendationMetaForAdItem and getRecommendationsMetaForAdItemDialog */
export const normalizeAdItemRecommendationApiResponse = (
  apiResponse: GetAdItemRecommendationByIdQuery['getAdItemRecommendationById'] | null | undefined,
): {
  recommendations: Record<string, any>;
  impacts: Partial<Record<RecommendationKey, RecommendationImpact>>;
} => {
  const recommendations: Record<string, any> = {};
  const impacts: Partial<Record<RecommendationKey, RecommendationImpact>> = {};

  if (!apiResponse) {
    return { recommendations, impacts };
  }

  const adSlotMapping = apiResponse.adSlotMapping;
  if (adSlotMapping?.values?.length) {
    const values = adSlotMapping.values.filter(Boolean) as Array<{ id?: string | null; name?: string | null }>;
    recommendations.adSlotIds = values.map(v => v.id);
    recommendations.adSlotMapping = values;
    if (adSlotMapping.impact) {
      impacts[RecommendationKey.AdSlotIds] = adSlotMapping.impact;
    }
  }

  const placementMapping = apiResponse.placementMapping;
  if (placementMapping?.values?.length) {
    const values = placementMapping.values.filter(Boolean) as Array<{ id?: string | null; name?: string | null }>;
    recommendations.placementIds = values.map(v => v.id);
    recommendations.placementMapping = values;
    if (placementMapping.impact) {
      impacts[RecommendationKey.PlacementIds] = placementMapping.impact;
    }
  }

  const keywordType = apiResponse.keywordType;
  if (keywordType?.values) {
    recommendations.keywordType = keywordType.values;
    if (keywordType.impact) {
      impacts[RecommendationKey.KeywordType] = keywordType.impact;
    }
  }

  const keywords = apiResponse.keywords;
  if (keywords?.values?.length) {
    const values = keywords.values.filter(Boolean) as string[];
    recommendations.keywords = values;
    if (keywords.impact) {
      impacts[RecommendationKey.Keywords] = keywords.impact;
    }
  }

  const pageCategories = apiResponse.pageCategories;
  if (pageCategories?.values?.length) {
    const values = pageCategories.values.filter(Boolean) as Array<{ id?: string | null; name?: string | null }>;
    recommendations.pageCategories = values.map(v => v.id);
    if (pageCategories.impact) {
      impacts[RecommendationKey.PageCategories] = pageCategories.impact;
    }
  }

  const pageCategoriesExact = apiResponse.pageCategoriesExact;
  if (pageCategoriesExact?.values?.length) {
    const values = pageCategoriesExact.values.filter(Boolean) as Array<{ id?: string | null; name?: string | null }>;
    recommendations.pageCategoriesExact = values.map(v => v.id);
    if (pageCategoriesExact.impact) {
      impacts[RecommendationKey.PageCategoriesExact] = pageCategoriesExact.impact;
    }
  }

  if (recommendations.pageCategories?.length || recommendations.pageCategoriesExact?.length) {
    type ValueItem = { id?: string | null; name?: string | null };
    const toExact = (exact: boolean) => (v: ValueItem) => ({ ...v, isPageCategoryExact: exact });
    const pageCatValues = (pageCategories?.values ?? []).filter((v): v is ValueItem => v != null);
    const pageCatExactValues = (pageCategoriesExact?.values ?? []).filter((v): v is ValueItem => v != null);
    recommendations.pageCategoryMapping = [
      ...pageCatValues.map(toExact(false)),
      ...pageCatExactValues.map(toExact(true)),
    ];
  }

  return { recommendations, impacts };
};

const IMPACT_TO_IMPRESSIONS_LABEL = 'Impact to impressions';

/** Structured impact for UI: percentage values to show as chips (each with ↑), plus the label. */
export const getRecommendationImpactDisplay = (
  impact?: RecommendationImpact | null,
): { percentageValues: number[]; label: string } | null => {
  if (!impact) return null;
  const { min, max } = impact;
  if (min != null && max != null && min !== max) {
    return { percentageValues: [min, max], label: IMPACT_TO_IMPRESSIONS_LABEL };
  }
  const single = min ?? max;
  if (single != null) {
    return { percentageValues: [single], label: IMPACT_TO_IMPRESSIONS_LABEL };
  }
  return null;
};

/** Format impact as a single string (e.g. for tooltips or plain text). */
export const formatRecommendationImpact = (impact?: RecommendationImpact | null): string => {
  const display = getRecommendationImpactDisplay(impact);
  if (!display) return '';
  const { percentageValues, label } = display;
  if (percentageValues.length === 2) {
    return `${percentageValues[0]}% - ${percentageValues[1]}% ${label}`;
  }
  return `${percentageValues[0]}% ${label}`;
};

export const getRecommendationsMetaForAdItemDialog = (
  recommendations?: Record<string, any>,
  config: {
    adItem?: Maybe<AdItem>;
    visibleRecommendations: Array<RecommendationMeta>;
    isAutoUpdateKeywords?: boolean;
    isAutoUpdatePageCategories?: boolean;
    impacts?: Partial<Record<RecommendationKey, RecommendationImpact>>;
  } = {
    visibleRecommendations: [],
  },
) => {
  if (!recommendations) {
    return [];
  }
  const { adItem, visibleRecommendations = [], isAutoUpdateKeywords, isAutoUpdatePageCategories, impacts } = config;
  const rec: Array<{
    title: string;
    key: RecommendationKey;
    current?: string;
    recommended?: string | Array<string>;
    recommendationMapping?: Array<{
      name: string;
      isPageCategoryExact?: boolean;
    }>;
    disabled?: boolean;
    meta?: string | number | Array<string | number>;
    impact?: RecommendationImpact;
  }> = [];
  if (recommendations?.adSlotMapping?.length > 0) {
    rec.push({
      title: 'Ad Slots',
      key: RecommendationKey.AdSlotIds,
      recommended: recommendations.adSlotMapping.map((item: any) => item.name),
      recommendationMapping: recommendations.adSlotMapping,
      meta: recommendations.adSlotIds ?? [],
      impact: impacts?.[RecommendationKey.AdSlotIds],
    });
  }
  if (recommendations?.placementMapping?.length > 0) {
    rec.push({
      title: 'Placements',
      key: RecommendationKey.PlacementIds,
      recommended: recommendations.placementMapping.map((item: any) => item.name),
      recommendationMapping: recommendations.placementMapping,
      meta: recommendations.placementIds ?? [],
      impact: impacts?.[RecommendationKey.PlacementIds],
    });
  }
  if (recommendations?.keywordType) {
    rec.push({
      title: 'Keyword Match Type',
      key: RecommendationKey.KeywordType,
      current: adItem?.keywordType ? `Current: ${toTitleCase(adItem?.keywordType)}` : '',
      recommended: `Recommended: ${toTitleCase(recommendations.keywordType)}`,
      recommendationMapping: recommendations.keywordType,
      meta: recommendations.keywordType,
      impact: impacts?.[RecommendationKey.KeywordType],
    });
  }
  if (recommendations?.keywords?.length > 0) {
    rec.push({
      title: 'Keywords',
      key: RecommendationKey.Keywords,
      recommended: recommendations.keywords,
      recommendationMapping: recommendations.keywords,
      meta: recommendations.keywords ?? [],
      disabled: isAutoUpdateKeywords,
      impact: impacts?.[RecommendationKey.Keywords],
    });
  }
  if (recommendations?.pageCategoryMapping?.length > 0) {
    const pageCategoriesExact = recommendations.pageCategoryMapping.filter((item: any) => item.isPageCategoryExact);
    const pageCategories = recommendations.pageCategoryMapping.filter((item: any) => !item.isPageCategoryExact);
    if (pageCategoriesExact.length > 0) {
      rec.push({
        title: 'Page Categories (Exact)',
        key: RecommendationKey.PageCategoriesExact,
        recommended: pageCategoriesExact.map((item: any) => item.name),
        recommendationMapping: pageCategoriesExact,
        meta: recommendations?.pageCategoriesExact,
        disabled: isAutoUpdatePageCategories,
        impact: impacts?.[RecommendationKey.PageCategoriesExact],
      });
    }
    if (pageCategories.length > 0) {
      rec.push({
        title: 'Page Categories',
        key: RecommendationKey.PageCategories,
        recommended: pageCategories.map((item: any) => item.name),
        recommendationMapping: pageCategories,
        meta: recommendations?.pageCategories,
        disabled: isAutoUpdatePageCategories,
        impact: impacts?.[RecommendationKey.PageCategories],
      });
    }
  }
  return rec.filter(item => visibleRecommendations.some(visibleItem => visibleItem.key === item.key));
};
