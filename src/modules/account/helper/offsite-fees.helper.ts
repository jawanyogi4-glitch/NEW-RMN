import { EnumOffsiteInvoiceTerm, EnumOffsitePaymentTerm, OffsiteFeesInput, SeatResponse } from 'types';
import { DSP_CHANNELS } from '@/common/constants';

export const getOffsiteFeeChannelName = (channelCode: string, seats?: Array<SeatResponse | null> | null): string => {
  const seatName = seats?.find(seat => seat?.channelCode === channelCode)?.channelName;
  if (seatName) return seatName;

  return DSP_CHANNELS[channelCode] ?? channelCode;
};

const getConfiguredSeats = (seats: Array<SeatResponse | null> | null | undefined) =>
  (seats ?? []).filter(seat => Boolean(seat?.channelCode));

export const hasConfiguredSeats = (seats: Array<SeatResponse | null> | null | undefined) =>
  getConfiguredSeats(seats).length > 0;

export const buildOffsiteFeesFormValues = (): OffsiteFeesInput => {
  return {
    mediaHostingFee: {
      audioCpmFeeDollar: '0',
      ctvCpmFeeDollar: '0',
      displayCpmFeeDollar: '0',
      invoiceTerm: EnumOffsiteInvoiceTerm.Monthly,
      mediaFeePct: '0',
      nativeCpmFeeDollar: '0',
      paymentTerm: EnumOffsitePaymentTerm.Net30,
      videoCpmFeeDollar: '0',
    },
    platformFeeTiers: [],
  };
};

export const OFFSITE_FEES_INFO_BANNER_TITLE = 'All fee calculations are based on Ad delivery cost';
export const OFFSITE_FEES_INFO_BANNER_MESSAGE = `Both media fees and platform fees are calculated as a percentage of the ad delivery cost 
(not the total billed amount). 
This applies across all channels and tiers configured below.`;

export const PLATFORM_FEES_INFO_BANNER_MESSAGE = `Tiers are evaluated against the cumulative ad delivery cost within the billing period. 
The rate for the matching tier is applied to the entire delivery cost in that tier band. All calculations are on ad delivery cost.`;

export const OFFSITE_FEES_NO_SEATS_MESSAGE =
  'No ad account seats are configured or available. Integrate ad account seats under Integrations to configure off-site fees per channel.';
