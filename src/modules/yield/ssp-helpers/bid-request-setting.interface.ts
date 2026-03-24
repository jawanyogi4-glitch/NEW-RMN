import { AuctionType, Currency, SspBiddingType } from 'types';

export interface BidRequestSettingFormInput {
  advertisers?: Array<string>;
  allowAdvertisers?: boolean;
  allowedLanguage: string;
  auctionType: AuctionType;
  biddingType: SspBiddingType;
  blockedApps?: Array<string>;
  blockedCategories?: Array<string>;
  currency: Currency;
  timeoutSec?: string;
}
