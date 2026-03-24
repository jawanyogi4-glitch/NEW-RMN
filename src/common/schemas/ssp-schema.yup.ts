import * as yup from 'yup';

export const BID_REQUEST_SETTING_SCHEMA = yup.object().shape({
  auctionType: yup.string().required('Please select Auction Type'),
  allowedLanguage: yup.string().required('Please select Language'),
  biddingType: yup.string().required('Please select Bidding Type'),
  currency: yup.string().required('Please select currency'),
  timeoutSec: yup
    .number()
    .typeError('Please enter time in numbers only')
    .integer('Please enter a valid timeout (in seconds only)')
    .min(0, 'Timeout seconds can not be negative')
    .max(300, 'Timeout seconds can not be more than 300 seconds'),
});

const ERROR_MESSAGE = {
  dealType: 'Please select Deal Type',
  siteAddress: 'Please enter site address',
  platform: 'Please select platform',
  assignedSiteId: 'Please enter assigned site id',
};

export const SSP_INTEGRATION_SCHEMA = yup.object().shape({
  dealType: yup.string().required(ERROR_MESSAGE.dealType),
  siteId: yup.array().of(
    yup.object().shape({
      siteAddress: yup.string().required(ERROR_MESSAGE.siteAddress),
      platform: yup.string().required(ERROR_MESSAGE.platform),
      assignedSiteIds: yup.array().min(1, ERROR_MESSAGE.assignedSiteId).required(ERROR_MESSAGE.assignedSiteId),
    }),
  ),
});
