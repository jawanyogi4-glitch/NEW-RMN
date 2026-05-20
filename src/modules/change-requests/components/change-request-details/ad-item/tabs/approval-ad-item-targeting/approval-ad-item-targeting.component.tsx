import { AdItem } from 'types';
import { useMemo } from 'react';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import {
  annotateApprovalChanges,
  annotateKeywordTargetingApprovalChanges,
  annotatePageCategoryTargetingApprovalChanges,
  annotateKeyValuesApprovalChanges,
  buildPageCategoryMetaBySourceId,
  getUpdatedValueTargetingResponses,
} from '@/modules/change-requests/helpers/change-request.helper';
import ApprovalAudienceTargeting from '../../../common/approval-audience-targeting/approval-audience-targeting.component';

interface IApprovalAdItemTargeting {
  adItem: AdItem;
}

const ApprovalAdItemTargeting: React.FC<IApprovalAdItemTargeting> = props => {
  const { adItem } = props;
  const { enableDemographicTargeting, enableKeyValuesTargeting } = useFeatureFlag();

  const { getItemUpdatedFields, isDynamicApproval } = useChangeRequestDetailsHelper();
  const updatedFields = getItemUpdatedFields(Number(adItem?.id), 'ad-item');

  const {
    excludedKeywords,
    keywords,
    pageCategories,
    pageCategoriesExact,
    demographics,
    cohortMapping,
    keyValuesMapping,
  } = useMemo(() => {
    const shouldConsiderUpdate = isDynamicApproval && updatedFields !== undefined;
    const updatedRecord = updatedFields as Record<string, unknown> | undefined;

    const categoryMetaBySourceId = buildPageCategoryMetaBySourceId(
      adItem.pageCategoryMapping as Array<{ id?: string; name?: string }> | undefined,
      (updatedRecord as { pageCategoryMapping?: Array<{ id?: string; name?: string }> } | undefined)
        ?.pageCategoryMapping,
    );

    const pageCategories = annotatePageCategoryTargetingApprovalChanges({
      original: adItem.pageCategoriesResponse ?? [],
      updated: getUpdatedValueTargetingResponses(updatedRecord, 'broad'),
      shouldConsiderUpdate,
      categoryMetaBySourceId,
    });
    const pageCategoriesExact = annotatePageCategoryTargetingApprovalChanges({
      original: adItem.pageCategoriesExactResponse ?? [],
      updated: getUpdatedValueTargetingResponses(updatedRecord, 'exact'),
      shouldConsiderUpdate,
      categoryMetaBySourceId,
    });

    const originalKeywords = adItem.keywordsResponse ?? [];
    const originalExcludedKeywords = adItem.excludedKeywordsResponse ?? [];

    const keywords = annotateKeywordTargetingApprovalChanges({
      original: originalKeywords,
      updated: getUpdatedValueTargetingResponses(updatedRecord, 'included'),
      shouldConsiderUpdate,
    });
    const excludedKeywords = annotateKeywordTargetingApprovalChanges({
      original: originalExcludedKeywords,
      updated: getUpdatedValueTargetingResponses(updatedRecord, 'excluded'),
      shouldConsiderUpdate,
    });

    const demographics = annotateApprovalChanges({
      original: (adItem.demographics as Array<Record<'city' | 'state' | 'country', string>>) ?? [],
      updated: updatedFields?.demographics as Array<Record<'city' | 'state' | 'country', string>>,
      key: 'city',
      shouldConsiderUpdate,
    });

    const cohortMapping = annotateApprovalChanges({
      original: adItem.cohortMapping ?? [],
      updated: updatedFields?.cohortMapping,
      key: 'id',
      shouldConsiderUpdate,
    });

    const keyValuesMapping = annotateKeyValuesApprovalChanges({
      original: adItem.keyValues ?? ([] as any),
      updated: updatedFields?.keyValues as any,
      shouldConsiderUpdate,
    });

    return {
      pageCategories,
      pageCategoriesExact,
      keywords,
      excludedKeywords,
      demographics,
      cohortMapping,
      keyValuesMapping,
    };
  }, [adItem, updatedFields, isDynamicApproval]);

  return (
    <ApprovalAudienceTargeting
      pageCategories={{
        broadCategories: pageCategories,
        exactCategories: pageCategoriesExact,
        autoUpdate: updatedFields?.autoUpdatePageCategories,
        prevAutoUpdate: adItem.autoUpdatePageCategories,
      }}
      keywords={{
        autoUpdate: updatedFields?.autoUpdateKeywords,
        prevAutoUpdate: adItem.autoUpdateKeywords,
        includedKeywords: keywords,
        keywordType: adItem.keywordType,
        updatedKeywordType: updatedFields?.keywordType,
        excludedKeywords: excludedKeywords,
        excludeKeywordType: adItem.excludeKeywordType,
        updatedExcludeKeywordType: updatedFields?.excludeKeywordType,
      }}
      demographics={{
        list: demographics,
        showDemographics: enableDemographicTargeting,
      }}
      cohortMapping={cohortMapping}
      keyValues={{
        list: keyValuesMapping,
        showKeyValues: enableKeyValuesTargeting,
      }}
    />
  );
};

export default ApprovalAdItemTargeting;
