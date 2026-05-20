import { AdItemInput, AdItemType, Product, ProductCreativeInput } from 'types';
import { ProductCreativeFormInput, TAutoFillTargetingState } from '../context/autofill-targeting.provider';
import { getCreativeAutoCompletePayload } from './ad-item-form.helper';

type AutofillCreativeGenerationPlan =
  | { kind: 'skip' }
  | { kind: 'from-ad-item-form'; products: Array<Product> }
  | { kind: 'from-per-creative-rows'; rows: Array<ProductCreativeFormInput> };

const getAutofillCreativeGenerationPlan = (state: TAutoFillTargetingState): AutofillCreativeGenerationPlan => {
  if (state.productCreativeInput.length > 0) {
    return { kind: 'from-per-creative-rows', rows: state.productCreativeInput };
  }
  if (state.autoGenerateCreative && state.products.length > 0) {
    return { kind: 'from-ad-item-form', products: state.products };
  }
  return { kind: 'skip' };
};

const mapProductCreativeFormInputToBulkApiPayload = (row: ProductCreativeFormInput): ProductCreativeInput => {
  const { pageCategoriesInput, pageCategoriesExactInput, keywordsInput, ...rest } = row;
  return {
    ...rest,
    isTargetingSystemGenerated: true,
    pageCategoriesInput: pageCategoriesInput.map(({ value, targetingSourceType }) => ({
      value: value.sourceId,
      targetingSourceType,
    })),
    pageCategoriesExactInput: pageCategoriesExactInput.map(({ value, targetingSourceType }) => ({
      value: value.sourceId,
      targetingSourceType,
    })),
    keywordsInput,
  };
};

const getProductCreativeInputForBulkCreate = (
  adItemInput: AdItemInput,
  plan: AutofillCreativeGenerationPlan,
): Array<ProductCreativeInput> | null => {
  if (plan.kind === 'skip' || adItemInput.type !== AdItemType.Product) {
    return null;
  }
  if (plan.kind === 'from-ad-item-form') {
    return plan.products.map(product => getCreativeAutoCompletePayload({ adItem: adItemInput, product }));
  }
  return plan.rows.map(mapProductCreativeFormInputToBulkApiPayload);
};

type BulkCreativeAutofillController = {
  captureFromTargetingState: (state: TAutoFillTargetingState) => void;
  captureGenerationPlan: (plan: AutofillCreativeGenerationPlan) => void;
  reset: () => void;
  getCreateBulkCreativePayload: (adItemInput: AdItemInput) => Array<ProductCreativeInput> | null;
};

export const createBulkCreativeAutofillController = (): BulkCreativeAutofillController => {
  let snapshot: AutofillCreativeGenerationPlan = { kind: 'skip' };
  return {
    captureFromTargetingState(state: TAutoFillTargetingState) {
      snapshot = getAutofillCreativeGenerationPlan(state);
    },
    captureGenerationPlan(plan: AutofillCreativeGenerationPlan) {
      snapshot = plan;
    },
    reset() {
      snapshot = { kind: 'skip' };
    },
    getCreateBulkCreativePayload(adItemInput: AdItemInput) {
      return getProductCreativeInputForBulkCreate(adItemInput, snapshot);
    },
  };
};
