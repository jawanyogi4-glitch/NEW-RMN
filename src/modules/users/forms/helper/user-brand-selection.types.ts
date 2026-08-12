export enum BrandSelectionType {
  ParentCompany = 'parent company',
  Advertiser = 'advertiser',
}

export type ParentCompanyOption = {
  id: string | number;
  type: BrandSelectionType.ParentCompany;
  item: {
    name: string;
    advertiserMappings?: Array<{ id: number; name: string }>;
    status?: boolean;
  };
};

export type AdvertiserOption = {
  id: string | number;
  type: BrandSelectionType.Advertiser;
  item: {
    name: string;
    status?: boolean;
  };
};

export type BrandSelectionOption = ParentCompanyOption | AdvertiserOption;

export interface BrandSelectionResult {
  advertiserAccess: number[];
  selectionType: BrandSelectionType;
}
