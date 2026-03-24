import { SelectionFieldOption } from '../selection-field/selection-field.types';

export enum BrandSelectionType {
  ParentCompany = 'parent company',
  Advertiser = 'advertiser',
}

export type ParentCompanyOption = SelectionFieldOption & {
  type: BrandSelectionType.ParentCompany;
  item: {
    name: string;
    advertiserMappings?: Array<{ id: number; name: string }>;
  };
};

export type AdvertiserOption = SelectionFieldOption & {
  type: BrandSelectionType.Advertiser;
  item: {
    name: string;
    status?: boolean;
  };
};

export type BrandSelectionOption = ParentCompanyOption | AdvertiserOption;

export interface BrandSelectionProps {
  selectedItems: Array<BrandSelectionOption>;
  onSelectionChange: (items: Array<BrandSelectionOption>) => void;
  disabled?: boolean;
  testId?: string;
  disableParentAdvertiserSelection?: boolean;
}

// For converting to backend format
export interface BrandSelectionResult {
  advertiserAccess: number[];
  selectionType: BrandSelectionType;
}
