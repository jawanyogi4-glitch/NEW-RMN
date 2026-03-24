import { PropsWithChildren, SetStateAction, createContext, useContext, useState } from 'react';
import { Product, ProductCreativeInput } from 'types';
import { PageCategoryWithExact } from '../helper/ad-unit-placement-field.helper';

type TAutoFillTargetingState = Partial<{
  autoGenerateCreative: boolean;
  productCreativeInput?: Array<
    Omit<ProductCreativeInput, 'pageCategories' | 'pageCategoriesExact'> & {
      pageCategories: Array<PageCategoryWithExact>;
      pageCategoriesExact: Array<PageCategoryWithExact>;
    }
  >;
  products?: Array<Product>;
  pageCategoryIds?: Array<PageCategoryWithExact>;
  pageCategoryExactIds?: Array<PageCategoryWithExact>;
  keywords?: Array<string>;
  autoUpdatePageCategories: boolean;
  autoUpdateKeywords: boolean;
}>;

type TAutoFillTargeting = {
  targetingState: TAutoFillTargetingState;
  setTargetingState: React.Dispatch<SetStateAction<TAutoFillTargetingState>>;
  resetTargetingState: () => void;
};

const initialTargetingState: TAutoFillTargetingState = {
  autoGenerateCreative: false,
  productCreativeInput: [],
  products: [],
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

  const resetTargetingState = () => {
    setTargetingState(initialTargetingState);
  };

  return (
    <AutoFillTargetingContext.Provider
      value={{
        targetingState,
        setTargetingState,
        resetTargetingState,
      }}
    >
      {children}
    </AutoFillTargetingContext.Provider>
  );
};

const useAutoFillTargeting = () => useContext(AutoFillTargetingContext);

export { AutoFillTargetingProvider, useAutoFillTargeting };
