import { AuctionType, Currency, Maybe, SspBiddingType, SspBidRequestSettings, SspBidRequestSettingsInput } from 'types';
import { BidRequestSettingFormInput } from './bid-request-setting.interface';

export const getInitialSSPBidRequestValues = (
  bidRequest?: Partial<Maybe<SspBidRequestSettings>>,
): BidRequestSettingFormInput | null => {
  if (bidRequest?.createdAt) {
    return {
      allowedLanguage: bidRequest?.allowedLanguage ?? '',
      auctionType: bidRequest?.auctionType ?? AuctionType.FirstPrice,
      biddingType: bidRequest?.biddingType ?? SspBiddingType.DaisyChain,
      currency: (bidRequest?.currency as Currency) ?? Currency.Usd,
      blockedApps: bidRequest?.blockedApps ?? [],
      timeoutSec: `${bidRequest.timeoutSec ?? ''}`,
      blockedCategories: bidRequest?.blockedCategories ?? [],
      allowAdvertisers: Number(bidRequest?.allowedAdvertisers?.length) > 0,
      advertisers:
        Number(bidRequest?.allowedAdvertisers?.length) > 0
          ? (bidRequest?.allowedAdvertisers as string[])
          : (bidRequest?.blockedAdvertisers as string[]),
    };
  }
  return null;
};

export const generateBidRequestPayload = (values: BidRequestSettingFormInput): SspBidRequestSettingsInput => {
  const { allowAdvertisers, advertisers, ...rest } = values;
  return {
    ...rest,
    timeoutSec: Number(rest.timeoutSec),
    ...(allowAdvertisers
      ? {
          allowedAdvertisers: advertisers,
          blockedAdvertisers: [],
        }
      : {
          allowedAdvertisers: [],
          blockedAdvertisers: advertisers,
        }),
  };
};
