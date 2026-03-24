import { AdItem } from 'types';
import { useMemo } from 'react';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import {
  annotateApprovalChanges,
  annotateKeyValuesApprovalChanges,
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
    const originalPageCategoriesExact = adItem.pageCategoryMapping?.filter(item => item.isPageCategoryExact) ?? [];
    const originalPageCategories = adItem.pageCategoryMapping?.filter(item => !item.isPageCategoryExact) ?? [];

    const updatedPageCategoriesExact = updatedFields?.pageCategoryMapping?.filter(item => item.isPageCategoryExact);
    const updatedPageCategories = updatedFields?.pageCategoryMapping?.filter(item => !item.isPageCategoryExact);

    const pageCategoriesExact = annotateApprovalChanges({
      original: originalPageCategoriesExact,
      updated: updatedPageCategoriesExact,
      key: 'id',
      shouldConsiderUpdate,
    });

    const pageCategories = annotateApprovalChanges({
      original: originalPageCategories,
      updated: updatedPageCategories,
      key: 'id',
      shouldConsiderUpdate,
    });

    const keywords = annotateApprovalChanges({
      original: (adItem.keywords as Array<string>) ?? [],
      updated: updatedFields?.keywords as Array<string>,
      shouldConsiderUpdate,
    });
    const excludedKeywords = annotateApprovalChanges({
      original: (adItem.excludedKeywords as Array<string>) ?? [],
      updated: updatedFields?.excludedKeywords as Array<string>,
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
