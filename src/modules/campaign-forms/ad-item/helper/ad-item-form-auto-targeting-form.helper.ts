import { useMemo, useRef, useState } from 'react';
import { AudienceTargetIncludeKeywordType, Maybe, Product, TargetingSourceType } from 'types';
import { useFormik } from 'formik';
import TargetingAutoFillService from '@/services/targeting-autofill/targeting-autofill.service';
import { autoFillTargetingSchema } from '@/common/schemas/ad-item.schema.yup';
import { ProductCreativeFormInput } from '../context/autofill-targeting.provider';
import { PageCategoryWithExact } from './ad-unit-placement-field.helper';

type ProductChange = { type: 'add'; selected: Product[] } | { type: 'remove'; selected: Product };

type TPageCategoryTargeting = {
  broadMatching: Array<PageCategoryWithExact>;
  exactMatching: Array<PageCategoryWithExact>;
  autoUpdate: boolean;
  warnings: Array<Maybe<string>>;
};

type TKeywordsTargeting = {
  keywords: Array<string>;
  autoUpdate: boolean;
  type: AudienceTargetIncludeKeywordType;
};

export type AutoFillTargetingType = 'ad-item' | 'creative';

export type TCreativeTargeting = {
  name: string;
  product: Product;
  targeting: {
    pageCategory: TPageCategoryTargeting;
    keywords: TKeywordsTargeting;
  };
};

export type TAutoFillForm = {
  pageCategories: TPageCategoryTargeting;
  keywords: TKeywordsTargeting;
  targetedAt?: AutoFillTargetingType;
  autoGenerateCreative: boolean;
  creativeTargeting?: Array<TCreativeTargeting>;
  isTargetingSystemGenerated: boolean;
};

export type TargetingAutoFillSaveParams = {
  pageCategories: Omit<TPageCategoryTargeting, 'warnings'>;
  keywords: TKeywordsTargeting;
  isTargetingSystemGenerated: boolean;
  productCreativeInput?: Array<ProductCreativeFormInput>;
  generated: {
    products: Array<Product>;
    autoGenerateCreative: boolean;
    keywords: Array<string>;
    pageCategories: Array<PageCategoryWithExact>;
    pageCategoriesExact: Array<PageCategoryWithExact>;
  };
};

export type AutoTargetingProps<T> = {
  exactMatching: Array<T>;
  broadMatching: Array<T>;
  autoUpdate: boolean;
  handleAutoUpdateToggle?: (checked: boolean) => void;
  handleItemRemove?: (item: T, type: 'broadMatching' | 'exactMatching') => void;
  handleTargetingRemove?: () => void;
  showFallback?: boolean;
};

type TWarningType = Partial<{
  adItem: Record<'keywords' | 'pageCategory', boolean>;
  creative: Array<{ id: string; warning: Record<'keywords' | 'pageCategory', boolean> }>;
}>;

export const useTargetingAutoFillForAdItemHelper = ({
  handleSave,
  productsSelected = [],
}: {
  productsSelected?: Array<Product>;
  handleSave: (values: TargetingAutoFillSaveParams) => void;
}) => {
  const targetingAutofillService = useMemo(() => new TargetingAutoFillService(), []);
  const [selectedProducts, setSelectedProducts] = useState<Array<Product>>(productsSelected);

  const [isGeneratingTargeting, setIsGeneratingTargeting] = useState<boolean>(false);
  const isTargetingGenerated = useRef<boolean>(false);
  const detailsSectionRef = useRef<HTMLDivElement>(null);
  const warnings = useRef<TWarningType>({});
  const generatedTargeting = useRef<{
    keywords: Array<string>;
    pageCategories: Array<PageCategoryWithExact>;
    pageCategoriesExact: Array<PageCategoryWithExact>;
  }>({
    keywords: [],
    pageCategories: [],
    pageCategoriesExact: [],
  });

  const formState = useFormik<TAutoFillForm>({
    initialValues: {
      pageCategories: {
        broadMatching: [],
        exactMatching: [],
        autoUpdate: true,
        warnings: [],
      },
      keywords: {
        type: AudienceTargetIncludeKeywordType.BroadMatch,
        autoUpdate: false,
        keywords: [],
      },
      targetedAt: undefined,
      autoGenerateCreative: false,
      isTargetingSystemGenerated: false,
    },
    validationSchema: autoFillTargetingSchema,
    onSubmit: values => {
      const params: TargetingAutoFillSaveParams = {
        pageCategories: {
          autoUpdate: values.pageCategories.autoUpdate,
          broadMatching: values.pageCategories.broadMatching,
          exactMatching: values.pageCategories.exactMatching,
        },
        keywords: values.keywords,
        isTargetingSystemGenerated: values.isTargetingSystemGenerated,
        productCreativeInput: values.creativeTargeting?.map(item => ({
          name: item.name,
          autoUpdateKeywords: item.targeting.keywords.autoUpdate,
          autoUpdatePageCategories: item.targeting.pageCategory.autoUpdate,
          productId: item.product.id,
          contentUrl: item.product.thumbnail,
          keywordsInput: item.targeting.keywords.keywords.map(item => ({
            value: item,
            targetingSourceType: TargetingSourceType.Auto,
          })),
          keywordType: AudienceTargetIncludeKeywordType.BroadMatch,
          excludedKeywords: null,
          excludeKeywordType: null,
          pageCategoriesExactInput: item.targeting.pageCategory.exactMatching.map(item => ({
            value: item,
            targetingSourceType: TargetingSourceType.Auto,
          })),
          pageCategoriesInput: item.targeting.pageCategory.broadMatching.map(item => ({
            value: item,
            targetingSourceType: TargetingSourceType.Auto,
          })),
          isTargetingSystemGenerated: true,
        })),
        generated: {
          ...generatedTargeting.current,
          products: selectedProducts,
          autoGenerateCreative: values.autoGenerateCreative,
        },
      };
      handleSave(params);
    },
  });

  const { values, setValues } = formState;

  const resetReferences = () => {
    isTargetingGenerated.current = false;
    warnings.current = {};
    generatedTargeting.current = {
      keywords: [],
      pageCategories: [],
      pageCategoriesExact: [],
    };
  };

  const resetForm = () => {
    resetReferences();
    formState.resetForm();
  };

  const handleProductChange = (action: ProductChange) => {
    if (action.type === 'add') {
      setSelectedProducts(action.selected);
    } else if ((action.type = 'remove')) {
      setSelectedProducts(prev => prev.filter(prevItem => prevItem.id !== action.selected.id));
    }
    resetForm();
  };

  const handleTargetingTypeChange = (type: AutoFillTargetingType) => {
    resetReferences();
    setValues(prev => ({
      ...prev,
      creativeTargeting: [],
      targetedAt: prev.targetedAt !== type ? type : undefined,
      autoGenerateCreative: type === 'creative' ? true : prev.autoGenerateCreative,
    }));
    formState.validateForm();
  };

  const handleGenerateTargetingAtAdItem = async () => {
    const response = await targetingAutofillService.getAutofillFields(
      {
        ids: selectedProducts.map(item => item.id),
      },
      { silent: true },
    );
    if (response?.productAutoFillByIds) {
      const generatedExactMatches =
        (response.productAutoFillByIds?.categories?.exactMatches?.map(item => ({
          ...item,
          isExact: true,
          isGenerated: true,
        })) as Array<PageCategoryWithExact>) ?? [];
      const generatedBroadMatches =
        (response.productAutoFillByIds?.categories?.broadMatches?.map(item => ({
          ...item,
          isExact: false,
          isGenerated: true,
        })) as Array<PageCategoryWithExact>) ?? [];
      const receivedKeywords = (response.productAutoFillByIds.keywords as string[]) ?? [];

      const hasKeywordsError = !receivedKeywords.length;
      const hasPageCategoriesError = !generatedExactMatches.length && !generatedBroadMatches.length;

      warnings.current = {
        adItem: {
          keywords: hasKeywordsError,
          pageCategory: hasPageCategoriesError,
        },
      };

      generatedTargeting.current = {
        keywords: receivedKeywords,
        pageCategories: generatedBroadMatches,
        pageCategoriesExact: generatedExactMatches,
      };

      formState.setValues(prev => ({
        ...prev,
        pageCategories: {
          broadMatching: generatedBroadMatches,
          exactMatching: generatedExactMatches,
          autoUpdate: true,
          warnings: response.productAutoFillByIds.categories?.warnings ?? [],
        },
        keywords: {
          ...prev.keywords,
          keywords: receivedKeywords,
          autoUpdate: false,
        },
        isTargetingSystemGenerated: true,
      }));
    }
  };

  const handleGenerateTargetingAtCreative = async () => {
    const ids = selectedProducts.map(item => item.id);
    const response = await targetingAutofillService.getProductAutoFillForCreatives(
      {
        ids,
      },
      { silent: true },
    );
    if (response && response.productAutoFillForCreatives) {
      const creativeErrors: Array<{ id: string; warning: Record<'keywords' | 'pageCategory', boolean> }> = [];
      const creativeTargeting = response.productAutoFillForCreatives.map(item => {
        const product = selectedProducts.find(productItem => productItem.id === item?.productId) as Product;
        const hasKeywordsError = !item?.keywords?.length;
        const hasPageCategoriesError =
          !item?.categories?.broadMatches?.length && !item?.categories?.exactMatches?.length;
        if (hasKeywordsError || hasPageCategoriesError) {
          creativeErrors.push({
            id: product.id,
            warning: {
              keywords: hasKeywordsError,
              pageCategory: hasPageCategoriesError,
            },
          });
        }

        return {
          name: '',
          product,
          targeting: {
            pageCategory: {
              autoUpdate: true,
              broadMatching: item?.categories?.broadMatches as Array<PageCategoryWithExact>,
              exactMatching: item?.categories?.exactMatches as Array<PageCategoryWithExact>,
              warnings: item?.categories?.warnings as Array<string>,
            },
            keywords: {
              autoUpdate: false,
              type: AudienceTargetIncludeKeywordType.BroadMatch,
              keywords: (item?.keywords as Array<string>) ?? [],
            },
          },
        };
      });

      if (creativeErrors.length) {
        warnings.current = {
          creative: creativeErrors,
        };
      }

      setValues(prev => ({
        ...prev,
        creativeTargeting,
      }));
    }
  };

  const handleGenerateTargeting = async () => {
    setIsGeneratingTargeting(true);
    if (formState.values.targetedAt === 'ad-item') {
      await handleGenerateTargetingAtAdItem();
    } else {
      await handleGenerateTargetingAtCreative();
    }
    isTargetingGenerated.current = true;
    setIsGeneratingTargeting(false);
    // delay so that component is mounted and reference is attached
    setTimeout(() => {
      if (detailsSectionRef.current) {
        detailsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 500);
  };

  const checkPageCategorySet = (pageCategory: TPageCategoryTargeting) =>
    pageCategory.broadMatching.length > 0 || pageCategory.exactMatching.length > 0 || pageCategory.autoUpdate;

  const checkKeywordsSet = (keywords: TKeywordsTargeting) => keywords.autoUpdate || keywords.keywords?.length > 0;

  const isSubmitButtonDisabled = useMemo(() => {
    if (isTargetingGenerated.current) {
      if (values.targetedAt === 'ad-item') {
        const isPageCategorySet = checkPageCategorySet(values.pageCategories);
        const isKeywordsSet = checkKeywordsSet(values.keywords);
        const isAutoGeneratedCreatives = values.autoGenerateCreative;
        return !isPageCategorySet && !isKeywordsSet && !isAutoGeneratedCreatives;
      }
      if (values.targetedAt === 'creative') {
        const { creativeTargeting } = values;
        const isPageCategorySet = creativeTargeting?.some(item => checkPageCategorySet(item.targeting.pageCategory));
        const isKeywordsSet = creativeTargeting?.some(item => checkKeywordsSet(item.targeting.keywords));
        const isNameSet = creativeTargeting?.every(item => item.name);
        return (!isPageCategorySet && !isKeywordsSet) || !isNameSet;
      }
      return true;
    }
    return true;
  }, [values]);

  return {
    formState,
    isTargetingGenerated: isTargetingGenerated.current,
    generatedTargetingValues: generatedTargeting.current,
    isGeneratingTargeting,
    handleTargetingTypeChange,
    handleGenerateTargeting,
    products: {
      selected: selectedProducts,
      handleChange: handleProductChange,
    },
    isSubmitButtonDisabled,
    warnings: warnings.current,
    detailsSectionRef,
  };
};
