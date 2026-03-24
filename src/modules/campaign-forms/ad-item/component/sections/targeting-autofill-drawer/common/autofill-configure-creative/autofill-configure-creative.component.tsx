import { CarterAccordion, carterColors, CarterInput, Typography } from 'shyftlabs-dsl';
import { FormikErrors } from 'formik';
import { CopyPlus } from '@/lib/icons';
import Field from '@/components/field/field.component';
import {
  AutoTargetingProps,
  TAutoFillForm,
  TCreativeTargeting,
} from '@/modules/campaign-forms/ad-item/helper/ad-item-form-auto-targeting-form.helper';
import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';
import TargetingFormField from '../../../../targeting-form-field.component';
import AutoFillPageCategoryTargeting from '../autofill-page-category-targeting/autofill-page-category-targeting.component';
import AutoFillKeywordsTargeting from '../autofill-keywords-targeting/autofill-keywords-targeting.component';
import styles from './autofill-configure-creative.module.scss';

interface IAutoFillConfigureCreative {
  creativeTargeting: Array<Partial<TCreativeTargeting>>;
  isAdItemTargeting?: boolean;
  errors?: FormikErrors<TAutoFillForm>;
  handleUpdate?: (creative: TCreativeTargeting) => void;
  warnings?: Array<{ id: string; warning: Record<'keywords' | 'pageCategory', boolean> }>;
}

const AutoFillConfigureCreative: React.FC<IAutoFillConfigureCreative> = props => {
  const { creativeTargeting, isAdItemTargeting = false, warnings = [], errors = {}, handleUpdate } = props;

  const handleAutoUpdateToggle = (
    creative: Partial<TCreativeTargeting>,
    targetingType: 'keywords' | 'pageCategory',
  ) => {
    const updatedCreative = {
      ...creative,
      targeting: {
        ...creative.targeting,
        [targetingType]: {
          ...creative.targeting?.[targetingType],
          autoUpdate: !creative.targeting?.[targetingType].autoUpdate,
        },
      },
    };
    if (handleUpdate) {
      handleUpdate(updatedCreative as TCreativeTargeting);
    }
  };

  const handlePageCategoryRemove = (
    creative: Partial<TCreativeTargeting>,
    item: PageCategoryWithExact,
    type: 'broadMatching' | 'exactMatching',
  ) => {
    const updatedCreative = {
      ...creative,
      targeting: {
        ...creative.targeting,
        pageCategory: {
          ...creative.targeting?.pageCategory,
          [type]: creative.targeting?.pageCategory[type].filter(prevItem => prevItem.sourceId !== item.sourceId),
        },
      },
    };
    if (handleUpdate) {
      handleUpdate(updatedCreative as TCreativeTargeting);
    }
  };

  const handleKeywordsRemove = (creative: Partial<TCreativeTargeting>, item: string) => {
    const updatedCreative = {
      ...creative,
      targeting: {
        ...creative.targeting,
        keywords: {
          ...creative.targeting?.keywords,
          keywords: creative.targeting?.keywords.keywords?.filter(prevItem => prevItem !== item),
        },
      },
    };
    if (handleUpdate) {
      handleUpdate(updatedCreative as TCreativeTargeting);
    }
  };

  const handleCreativeNameChange = (creative: Partial<TCreativeTargeting>, name: string) => {
    const updatedCreative = {
      ...creative,
      name,
    };
    if (handleUpdate) {
      handleUpdate(updatedCreative as TCreativeTargeting);
    }
  };

  const getWarningForTargeting = (productId?: string, warningFor: 'keywords' | 'pageCategory' = 'keywords') => {
    if (!warnings.length) {
      return false;
    }
    return warnings.find(warning => warning.id === productId)?.warning?.[warningFor];
  };

  return (
    <TargetingFormField
      header={{
        icon: <CopyPlus />,
        title: 'Configure Creative',
      }}
      noPadding
      actionable={false}
      isTargetingAdded={creativeTargeting?.length > 0}
    >
      <div className={styles.container}>
        {creativeTargeting.map((creative, index) => (
          <CarterAccordion
            title={`Creative ${index + 1}`}
            backgroundColor={carterColors['grey-200']}
            hoverColor={carterColors['grey-300']}
            defaultOpen
          >
            <div className={styles.accordion_container}>
              <div className={styles.input_container}>
                <Field label="Selected Product" required fullWidth>
                  <div>
                    <CarterInput disabled value={creative?.product?.name} />
                    <Typography variant="caption-regular" verticalPadding="4px" horizontalPadding="4px">
                      Product ID: {creative.product?.partNumber} | SKU ID: {creative.product?.primarySkuId}
                    </Typography>
                  </div>
                </Field>
                <Field label="Creative Name" required fullWidth>
                  <CarterInput
                    value={creative.name}
                    required
                    placeholder="Add Creative Name"
                    errorMessage={(errors.creativeTargeting?.[index] as any)?.name}
                    disabled={isAdItemTargeting}
                    onChange={({ target }) => handleCreativeNameChange(creative, target.value)}
                  />
                </Field>
              </div>
              {!isAdItemTargeting && (
                <>
                  <AutoFillPageCategoryTargeting
                    {...(creative.targeting?.pageCategory as AutoTargetingProps<PageCategoryWithExact>)}
                    handleAutoUpdateToggle={() => handleAutoUpdateToggle(creative, 'pageCategory')}
                    showFallback={getWarningForTargeting(creative.product?.id, 'pageCategory')}
                    handleItemRemove={(item, type) => handlePageCategoryRemove(creative, item, type)}
                  />
                  <AutoFillKeywordsTargeting
                    autoUpdate={!!creative.targeting?.keywords.autoUpdate}
                    broadMatching={creative.targeting?.keywords.keywords ?? []}
                    exactMatching={[]}
                    showFallback={getWarningForTargeting(creative.product?.id, 'keywords')}
                    handleAutoUpdateToggle={() => handleAutoUpdateToggle(creative, 'keywords')}
                    handleItemRemove={item => handleKeywordsRemove(creative, item)}
                  />
                </>
              )}
            </div>
          </CarterAccordion>
        ))}
      </div>
    </TargetingFormField>
  );
};

export default AutoFillConfigureCreative;
