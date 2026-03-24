import { AdServeType } from 'types';

export const AdUnitFormInitialValues = {
  name: '',
  platformId: '',
  slotType: null,
  adWidth: 0,
  adHeight: 0,
  pageType: null,
  placementIds: [],
  placements: [],
  roadblockEligible: 'true',
  auctionEligible: true,
  advertiserEligible: true,
  status: true,
  advertiserIds: [],
  advertisers: [],
  targetWindow: 'default',
  adServeType: AdServeType.Fixed,
  floorPrice: null,
  adTag: '',
  preview: 'false',
  tileNumber: '',
};
