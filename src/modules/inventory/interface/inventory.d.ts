import { SlotType, PageType, AdServeType } from 'types';

type SlotTypeOrNull = SlotType | null;
type PageTypeOrNull = PageType | null;
type AdServeTypeOrNull = AdServeType | null;

export interface AdSlotObjProp {
  id: string;
  platformId: string;
  platformName: string;
  name: string;
  accountId?: any;
  slotType: SlotType;
  pageType: PageType;
  adServeType: AdServeType;
  targetWindow: string;
  roadblockEligible: boolean;
  floorPrice: float;
  adSize: string;
  adTag: string;
  auctionEligible: boolean;
  status: boolean;
  advertiserEligible: boolean;
  conquestEligible: boolean;
  preview: boolean;
  createdAt: string;
  updatedAt: string;
  pageType: string;
  clicks?: number;
  requests?: number;
  impressions?: number;
  placementIds: string[];
  placementNames: string[];
  advertiserIds: string[];
  preview: boolean;
  tileNumber?: number[] | null;
  adItemAdSlotMapping?: string[];
}

interface AdSizeProps {
  width: string | null;
  height: string | null;
}

export interface PlacementProps {
  id: string;
  name: string;
  platformId: string;
  adSlotIds: string[];
  adSlots: AdSlotObjProp[];
  createdAt?: string;
  updatedAt?: string;
}

interface PlacementTagProps {
  label: string;
  value: string;
}

export interface PlacementFormProps {
  name: string;
  platformId: string;
  adSlotIds?: string[];
  adSlotItems?: AdSlot[];
  slotType: string;
}

export interface SelectedFormProps {
  adSlotIds: string[];
  adSlots: AdSlotObjProp[];
}

export interface PlacementFilterProps {
  page: number;
  pageSize: number;
  searchText: string;
}

export interface PlacementFilterMenuProps {
  label: string;
  value: string;
}

export interface PlacementTotalAdSlotProps {
  adSlots: AdSlotObjProp[];
  adSlotIds: string[];
}

export interface SelectedAdUnits extends Array<AdSlotObjProp> {}

export interface AdUnitFormProps {
  name: string;
  platformId: string;
  slotType: SlotType;
  pageType: PageType;
  adWidth?: number;
  adHeight?: number;
  roadblockEligible: string;
  auctionEligible: boolean;
  advertiserEligible: boolean;
  status: boolean;
  preview: string;
  adServeType: AdServeTypeOrNull;
  targetWindow: string;
  floorPrice: number | null;
  advertisers: string[];
  advertiserIds: string[];
  placements: string[];
  placementIds: string[];
  preview: string;
  tileNumber?: string | null;
}

interface AdSlotFilters {
  name?: string | null;
  slotType?: SlotTypeOrNull;
  platformId?: string | null;
  platformName?: string | null;
  placementId?: string | null;
  placementName?: string | null;
  status?: boolean | null;
  fromDate?: TDate | null;
  toDate?: TDate | null;
}

export interface PlatformProps {
  id: string;
  name: string;
  accountId: string;
  type: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdvertiserTagProps {
  id: string;
  name: string;
  platform: string;
  adSlotIds: string[];
  adSlots: AdSlotObjProp[];
}

interface FilterProps {
  name?: String;
  platformName?: String;
  placementName?: String;
  adSlotType?: String;
  fromDate?: Date;
  toDate?: Date;
}

export interface ToastProps {
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  open: boolean;
}

export interface IAdUnitForm {
  isCompleted: { (formvalues: AdUnitFormProps): void };
  adUnitId?: string;
  level: string;
}
