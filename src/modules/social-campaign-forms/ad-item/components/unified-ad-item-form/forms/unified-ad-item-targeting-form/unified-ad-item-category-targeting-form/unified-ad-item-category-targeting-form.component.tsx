/* eslint-disable max-len */
import { CopyPlus } from 'lucide-react';
import { useMemo } from 'react';
import { useFormikContext } from 'formik';
import { carterColors } from 'shyftlabs-dsl';
import UnifiedTargetingPageCategoriesForm from '@/modules/social-campaign-forms/common/unified-targeting-page-categories-form/unified-targeting-page-categories-form.component';
import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';
import {
  UnifiedAdItemFormInput,
  UnifiedAudienceTargetingOptionType,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import logger from '@/common/logger';
import {
  handleUnifiedPageCategoryBatchUpdateForForm,
  handleUnifiedPageCategoryUpdateForForm,
} from '@/modules/social-campaign-forms/ad-item/helper/unified-page-category.helper';
import { useAdItemFormStatus } from '@/modules/social-campaign-forms/ad-item/context/ad-item-status.provider';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';

interface IUnifiedAdItemCategoryTargetingForm {
  handleRemoveTargeting: (type: UnifiedAudienceTargetingOptionType) => void;
}

const UnifiedAdItemCategoryTargetingForm: React.FC<IUnifiedAdItemCategoryTargetingForm> = ({
  handleRemoveTargeting,
}) => {
  const { isViewMode } = useAdItemFormStatus();

  const { initialValues, values, setValues } = useFormikContext<UnifiedAdItemFormInput>();
  const selectedCategoryList = useMemo(() => {
    const list: Array<PageCategoryWithExact> = [];
    if (values.context?.categories) {
      values.context?.categories.forEach(item => {
        list.push({
          ...item,
          isExact: false,
        });
      });
    }
    list.sort((a, b) => a.name?.localeCompare(b.name));
    return list;
  }, [values.context?.categories]);

  const updateSelectedCategory = (category: PageCategoryWithExact, operation: 'add' | 'update' | 'remove') => {
    try {
      const categories = handleUnifiedPageCategoryUpdateForForm(category, {
        operation,
        categories: values?.context?.categories || [],
      });
      setValues(prev => ({
        ...prev,
        context: {
          ...prev.context,
          categories: categories.categories,
        },
      }));
    } catch (error) {
      logger.error('Error in updateSelectedCategory:', error);
    }
  };

  const updateBatchCategories = (category: Array<PageCategoryWithExact>, operation: 'add' | 'remove') => {
    try {
      const categories = handleUnifiedPageCategoryBatchUpdateForForm(category, {
        operation,
        categories: values?.context?.categories || [],
      });

      setValues(prev => ({
        ...prev,
        context: {
          ...prev.context,
          categories: categories.categories,
        },
      }));
    } catch (error) {
      logger.error('Error in updateBatchCategories:', error);
    }
  };
  return (
    <FormCardLayout
      headerProps={{
        icon: <CopyPlus color={carterColors['red-700']} />,
        title: 'IAB Category Targeting',
        iconVariant: 'danger',
        subTitle: 'Select content categories where your ads will appear (IAB v2)',
      }}
      collapseProps={{
        onDismiss: () => handleRemoveTargeting('page-category'),
        showAddRemoveActions: true,
        isActive: Number(values.context?.categories?.length) > 0,
        defaultExpanded: Number(initialValues.context?.categories?.length) > 0,
      }}
    >
      <UnifiedTargetingPageCategoriesForm
        isEditable={!isViewMode}
        selectedCategories={selectedCategoryList}
        updateSelectedCategory={updateSelectedCategory}
        updateBatchCategories={updateBatchCategories}
      />
    </FormCardLayout>
  );
};

export default UnifiedAdItemCategoryTargetingForm;
