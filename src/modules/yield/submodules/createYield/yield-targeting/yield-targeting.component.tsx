import { carterColors, Typography, CarterAccordion } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { AudienceTargetExcludeKeywordType, AudienceTargetIncludeKeywordType } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import useCarterFormTracking from '@/contexts/form-tracking/carter-form-tracking.hook';
import { YieldFormInput } from '@/modules/yield/yield-helpers/yield.interface';
import TargetingKeyValuesForm from '@/modules/campaign-forms/ad-item/component/sections/common/targeting-keyvalues-form.component';
import TargetingKeywordsForm from '@/modules/campaign-forms/ad-item/component/sections/common/targeting-keywords-form.component';
import TargetingPageCategoryForm from '@/modules/campaign-forms/ad-item/component/sections/common/targeting-page-category-form.component';
import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';
import { useYieldFormStatus } from '../context/yield-form.provider';
import YieldTargetingFormField from '../common/yield-targeting-form-field/yield-targeting-form-field.component';
import styles from './yield-targeting.module.scss';

const YieldTargetingForm = () => {
  const { isAdvertiser } = useUser();
  const { isViewMode } = useYieldFormStatus();

  const { values, setFieldValue, setValues } = useFormikContext<YieldFormInput>();

  useCarterFormTracking();

  const updateSelectedCategory = (pageCategory: PageCategoryWithExact, operation: 'add' | 'update' | 'remove') => {
    const { isExact: _isExact, ...category } = pageCategory;
    if (operation === 'add') {
      setFieldValue('pageCategories', values.pageCategories?.concat(category));
      return;
    }
    setFieldValue(
      'pageCategories',
      values.pageCategories?.filter(prevItem => prevItem.id !== category.id),
    );
  };

  return (
    <CarterAccordion
      title={
        <Typography horizontalPadding="16px" variant="body-large-semibold" color={carterColors['text-900']}>
          Audience Targeting
        </Typography>
      }
      headerHeight="56px"
      variant="secondary"
      backgroundColor={carterColors.white}
    >
      <div className={styles.container}>
        <YieldTargetingFormField
          title="Page Category"
          actionable={!isViewMode}
          defaultOpen={!!values.pageCategories?.length}
        >
          <TargetingPageCategoryForm
            selectedCategories={values.pageCategories ?? []}
            updateSelectedCategory={updateSelectedCategory}
            isViewOnly={isViewMode}
            hideExact
          />
        </YieldTargetingFormField>
        <YieldTargetingFormField
          title="Keywords"
          actionable={!isViewMode}
          defaultOpen={Number(values.keywords?.length) > 0 || Number(values.excludedKeywords?.length) > 0}
          onClose={() => {
            setValues(prevValues => ({
              ...prevValues,
              keywordType: isAdvertiser
                ? AudienceTargetIncludeKeywordType.PhraseMatch
                : AudienceTargetIncludeKeywordType.BroadMatch,
              keywords: null,
              excludeKeywordType: AudienceTargetExcludeKeywordType.ExactMatch,
              excludedKeywords: null,
            }));
          }}
        >
          <TargetingKeywordsForm
            values={{
              keywords: values.keywords,
              keywordType: values.keywordType,
              excludedKeywords: values.excludedKeywords,
              excludeKeywordType: values.excludeKeywordType,
            }}
            handleChange={setFieldValue}
          />
        </YieldTargetingFormField>
        <YieldTargetingFormField
          title="Key/Values & Cohort"
          defaultOpen={
            (Number(values.keyValues?.length) > 0 && !!values.keyValues?.[0]?.name) ||
            Number(values.cohortList?.length) > 0
          }
          actionable={!isViewMode}
          onClose={() => {
            setValues(prevValues => ({
              ...prevValues,
              keyValues: [],
              cohortList: [],
            }));
          }}
        >
          <TargetingKeyValuesForm
            values={{
              keyValues: values.keyValues,
              cohortList: values.cohortList,
            }}
            handleChange={setFieldValue}
          />
        </YieldTargetingFormField>
      </div>
    </CarterAccordion>
  );
};

export default YieldTargetingForm;
