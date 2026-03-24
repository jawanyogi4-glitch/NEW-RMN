import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { Product } from 'types';
import { CloseIcon } from '@/lib/icons';
import ProgressDialog from '@/components/progress-dialog/progress-dialog.component';
import { PageCategoryWithExact } from '../../../helper/ad-unit-placement-field.helper';
import {
  TargetingAutoFillSaveParams,
  TCreativeTargeting,
  useTargetingAutoFillForAdItemHelper,
} from '../../../helper/ad-item-form-auto-targeting-form.helper';
import styles from './targeting-autofill-drawer.module.scss';
import AutoFillProductSelection from './common/autofill-product-selection/autofill-product-selection.component';
import AutoFillLevelSelection from './common/autofill-level-selection/autofill-level-selection.component';
import AdItemTargetingAutoFill from './common/ad-item-targeting-autofill/ad-item-targeting-autofill.component';
import CreativeTargetingAutoFill from './common/creative-targeting-autofill/creative-targeting-autofill.component';
import AutoFillPreSelectedProducts from './common/autofill-preselected-products/autofill-preselected-products.component';

interface ITargetingAutofillDrawer {
  adItemId?: string;
  handleClose: () => void;
  handleSave: (values: TargetingAutoFillSaveParams) => void;
  productsSelected?: Array<Product>;
}

const TargetingAutofillDrawer: React.FC<ITargetingAutofillDrawer> = props => {
  const { adItemId, productsSelected, handleClose, handleSave } = props;

  const {
    products,
    warnings,
    formState,
    detailsSectionRef,
    isTargetingGenerated,
    isGeneratingTargeting,
    isSubmitButtonDisabled,
    handleTargetingTypeChange,
    handleGenerateTargeting,
  } = useTargetingAutoFillForAdItemHelper({ productsSelected, handleSave });

  const { values, errors, setValues, submitForm } = formState;

  const handleAutoUpdateToggle = (type: 'keywords' | 'pageCategories') => {
    setValues(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        autoUpdate: !prev[type].autoUpdate,
      },
    }));
  };

  const handlePageCategoryRemove = (category: PageCategoryWithExact, type: 'broadMatching' | 'exactMatching') => {
    setValues(prev => ({
      ...prev,
      pageCategories: {
        ...prev.pageCategories,
        [type]: prev.pageCategories[type].filter(item => item.sourceId !== category.sourceId),
      },
    }));
  };

  const handleKeywordRemove = (item: string) => {
    setValues(prev => ({
      ...prev,
      keywords: {
        ...prev.keywords,
        keywords: prev.keywords?.keywords?.filter(prevItem => prevItem !== item) ?? [],
      },
    }));
  };

  const handleCreativeTargetingUpdate = (creative: TCreativeTargeting) => {
    setValues(prev => ({
      ...prev,
      creativeTargeting: prev.creativeTargeting?.map(prevItem =>
        prevItem.product.id === creative.product.id ? creative : prevItem,
      ),
    }));
  };

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.title_container}>
          <Typography variant="subtitle-semibold">Products</Typography>
          <Typography color={carterColors['grey-700']}>
            Select products that can be used to smart fill targeting options
          </Typography>
        </div>
        <CloseIcon size={20} onClick={handleClose} />
      </div>

      <div className={styles.body_container}>
        {adItemId && <AutoFillPreSelectedProducts adItemId={adItemId} />}
        <AutoFillProductSelection selected={products.selected} handleProductSelect={products.handleChange} />
        {products.selected.length > 0 && (
          <AutoFillLevelSelection
            autoGenerateCreative={values.autoGenerateCreative}
            selectedLevel={values.targetedAt}
            handleLevelChange={handleTargetingTypeChange}
            handleAutoGenerateCreativeCheck={checked => formState.setFieldValue('autoGenerateCreative', checked)}
          />
        )}
        {products.selected.length > 0 && formState.values.targetedAt !== undefined && (
          <div className={styles.smart_fill_wrapper}>
            <div className={styles.smart_fill_container}>
              <Typography color={carterColors['text-900']}>
                Smart fill Page Category and Keywords for Products you Select
              </Typography>
              <Button size="small" label="Generate Targeting" variant="secondary" onClick={handleGenerateTargeting} />
            </div>
          </div>
        )}

        {isTargetingGenerated && values.targetedAt === 'ad-item' && (
          <AdItemTargetingAutoFill
            containerRef={detailsSectionRef}
            pageCategory={{
              ...values.pageCategories,
              handleAutoUpdateToggle: () => handleAutoUpdateToggle('pageCategories'),
              handleItemRemove: handlePageCategoryRemove,
            }}
            keywords={{
              autoUpdate: values.keywords.autoUpdate,
              broadMatching: values.keywords.keywords ?? [],
              exactMatching: [],
              handleAutoUpdateToggle: () => handleAutoUpdateToggle('keywords'),
              handleItemRemove: handleKeywordRemove,
            }}
            autogenerateCreatives={values.autoGenerateCreative}
            warnings={warnings.adItem}
            products={products.selected}
          />
        )}

        {isTargetingGenerated && values.targetedAt === 'creative' && (
          <CreativeTargetingAutoFill
            containerRef={detailsSectionRef}
            productsInput={values.creativeTargeting}
            errors={errors}
            warnings={warnings.creative}
            handleCreativeTargetingUpdate={handleCreativeTargetingUpdate}
          />
        )}
      </div>
      <div className={styles.footer_container}>
        <Button label="Cancel" variant="text-only" size="small" onClick={handleClose} />
        <Button
          label="Save"
          size="small"
          disabled={isSubmitButtonDisabled || !formState.isValid}
          onClick={submitForm}
        />
      </div>
      <ProgressDialog
        loading={isGeneratingTargeting}
        title="Generating"
        subtitle="This may take few minutes"
        description="Please wait while we generate the Targeting"
      />
    </div>
  );
};

export default TargetingAutofillDrawer;
