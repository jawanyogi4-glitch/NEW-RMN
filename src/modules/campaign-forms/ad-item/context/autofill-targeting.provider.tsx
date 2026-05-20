import { PropsWithChildren, SetStateAction, createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Product, ProductCreativeInput } from 'types';
import { PageCategoryWithExact } from '../helper/ad-unit-placement-field.helper';
import { TargetingValueWithSourceType } from '../helper/ad-item-form-types';

type AutofillTargetingScope = 'none' | 'ad-item' | 'creative';

export type ProductCreativeFormInput = Omit<
  ProductCreativeInput,
  'pageCategories' | 'pageCategoriesExact' | 'keywords' | 'pageCategoriesInput' | 'pageCategoriesExactInput'
> & {
  pageCategoriesInput: Array<TargetingValueWithSourceType<PageCategoryWithExact>>;
  pageCategoriesExactInput: Array<TargetingValueWithSourceType<PageCategoryWithExact>>;
};

export type TAutoFillTargetingState = {
  autoGenerateCreative: boolean;
  targetingScope: AutofillTargetingScope;
  products: Array<Product>;
  productCreativeInput: Array<ProductCreativeFormInput>;
  pageCategoryIds: Array<PageCategoryWithExact>;
  pageCategoryExactIds: Array<PageCategoryWithExact>;
  keywords: Array<string>;
};

type TAutoFillTargeting = {
  targetingState: TAutoFillTargetingState;
  setTargetingState: React.Dispatch<SetStateAction<TAutoFillTargetingState>>;
  resetTargetingState: () => void;
};

const initialTargetingState: TAutoFillTargetingState = {
  autoGenerateCreative: false,
  targetingScope: 'none',
  products: [],
  productCreativeInput: [],
  pageCategoryIds: [],
  pageCategoryExactIds: [],
  keywords: [],
};

const AutoFillTargetingContext = createContext<TAutoFillTargeting>({
  targetingState: initialTargetingState,
  setTargetingState: () => {},
  resetTargetingState: () => {},
});

const AutoFillTargetingProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [targetingState, setTargetingState] = useState<TAutoFillTargetingState>(initialTargetingState);

  const resetTargetingState = useCallback(() => {
    setTargetingState(initialTargetingState);
  }, []);

  const contextValue = useMemo(
    () => ({
      targetingState,
      setTargetingState,
      resetTargetingState,
    }),
    [targetingState, resetTargetingState],
  );

  return <AutoFillTargetingContext.Provider value={contextValue}>{children}</AutoFillTargetingContext.Provider>;
};

const useAutoFillTargeting = () => useContext(AutoFillTargetingContext);

export { AutoFillTargetingProvider, useAutoFillTargeting };
