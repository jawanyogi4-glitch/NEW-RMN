import { Creative } from 'types';
import { useMemo } from 'react';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import { annotateApprovalChanges } from '@/modules/change-requests/helpers/change-request.helper';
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
    const originalPageCategoriesExact = creative.pageCategoryMapping?.filter(item => item.isPageCategoryExact) ?? [];
    const originalPageCategories = creative.pageCategoryMapping?.filter(item => !item.isPageCategoryExact) ?? [];

    const updatedPageCategoriesExact = updatedFields?.pageCategoryMapping?.filter(item => item.isPageCategoryExact);
    const updatedPageCategories = updatedFields?.pageCategoryMapping?.filter(item => !item.isPageCategoryExact);
    const shouldConsiderUpdate = isDynamicApproval && updatedFields !== undefined;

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
      original: (creative.keywords as Array<string>) ?? [],
      updated: updatedFields?.keywords as Array<string>,
      shouldConsiderUpdate,
    });
    const excludedKeywords = annotateApprovalChanges({
      original: (creative.excludedKeywords as Array<string>) ?? [],
      updated: updatedFields?.excludedKeywords as Array<string>,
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
