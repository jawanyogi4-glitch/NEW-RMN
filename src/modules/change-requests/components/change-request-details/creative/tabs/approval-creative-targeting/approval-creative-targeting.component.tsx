import { Creative } from 'types';
import { useMemo } from 'react';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import {
  annotateKeywordTargetingApprovalChanges,
  annotatePageCategoryTargetingApprovalChanges,
  buildPageCategoryMetaBySourceId,
  getUpdatedValueTargetingResponses,
} from '@/modules/change-requests/helpers/change-request.helper';
import ApprovalAudienceTargeting from '../../../common/approval-audience-targeting/approval-audience-targeting.component';
import styles from './approval-creative-targeting.module.scss';

interface IApprovalCreativeTargeting {
  creative: Creative;
}

const ApprovalCreativeTargeting: React.FC<IApprovalCreativeTargeting> = props => {
  const { creative } = props;
  const { isDynamicApproval, getItemUpdatedFields } = useChangeRequestDetailsHelper();
  const updatedFields = getItemUpdatedFields(Number(creative?.id), 'creative');

  const { excludedKeywords, keywords, pageCategories, pageCategoriesExact } = useMemo(() => {
    const shouldConsiderUpdate = isDynamicApproval && updatedFields !== undefined;
    const updatedRecord = updatedFields as Record<string, unknown> | undefined;

    const categoryMetaBySourceId = buildPageCategoryMetaBySourceId(
      creative.pageCategoryMapping as Array<{ id?: string; name?: string }> | undefined,
      (updatedRecord as { pageCategoryMapping?: Array<{ id?: string; name?: string }> } | undefined)
        ?.pageCategoryMapping,
    );

    const pageCategories = annotatePageCategoryTargetingApprovalChanges({
      original: creative.pageCategoriesResponse ?? [],
      updated: getUpdatedValueTargetingResponses(updatedRecord, 'broad'),
      shouldConsiderUpdate,
      categoryMetaBySourceId,
    });
    const pageCategoriesExact = annotatePageCategoryTargetingApprovalChanges({
      original: creative.pageCategoriesExactResponse ?? [],
      updated: getUpdatedValueTargetingResponses(updatedRecord, 'exact'),
      shouldConsiderUpdate,
      categoryMetaBySourceId,
    });

    const keywords = annotateKeywordTargetingApprovalChanges({
      original: creative.keywordsResponse ?? [],
      updated: getUpdatedValueTargetingResponses(updatedRecord, 'included'),
      shouldConsiderUpdate,
    });
    const excludedKeywords = annotateKeywordTargetingApprovalChanges({
      original: creative.excludedKeywordsResponse ?? [],
      updated: getUpdatedValueTargetingResponses(updatedRecord, 'excluded'),
      shouldConsiderUpdate,
    });

    return {
      pageCategories,
      pageCategoriesExact,
      keywords,
      excludedKeywords,
    };
  }, [creative, updatedFields, isDynamicApproval]);

  return (
    <div className={styles.container}>
      <ApprovalAudienceTargeting
        pageCategories={{
          autoUpdate: updatedFields?.autoUpdatePageCategories,
          prevAutoUpdate: creative?.autoUpdatePageCategories,
          broadCategories: pageCategories,
          exactCategories: pageCategoriesExact,
        }}
        keywords={{
          autoUpdate: updatedFields?.autoUpdateKeywords,
          prevAutoUpdate: creative?.autoUpdateKeywords,
          includedKeywords: keywords,
          keywordType: creative.keywordType,
          updatedKeywordType: updatedFields?.keywordType,
          excludedKeywords: excludedKeywords,
          excludeKeywordType: creative.excludeKeywordType,
          updatedExcludeKeywordType: updatedFields?.excludeKeywordType,
        }}
      />
    </div>
  );
};

export default ApprovalCreativeTargeting;
