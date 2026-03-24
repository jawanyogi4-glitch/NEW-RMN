import * as yup from 'yup';

export const getUnifiedAccountSchema = (isEditing: boolean = false) =>
  yup.object().shape({
    orgName: yup.string().required('Organization name is required'),
    adAccountId: yup.string().required('Ad Account ID is required'),
    channelCode: yup.string().required('Channel Code is required'),
    pixelId: yup.string().when('channelCode', {
      is: (val: string) => val !== 'SNAPCHAT',
      then: yup.string().required('Pixel ID is required'),
      otherwise: yup.string().optional(),
    }),
    adAccountSecret: yup.string().when('channelCode', {
      is: (val: string) => val !== 'SNAPCHAT',
      then: isEditing ? yup.string().optional() : yup.string().required('Ad Account Secret is required'),
      otherwise: yup.string().optional(),
    }),
    brandIds: yup.array().when('allowAllBrands', {
      is: false,
      then: yup.array().min(1, 'At least one user must be selected').required(),
    }),
    seatId: yup.string().required('Seat ID is required'),
    seatDescription: yup.string().optional(),
    yahooAdvertiserId: yup.string().when('channelCode', {
      is: 'YAHOO_DSP',
      then: yup.string().required('Yahoo Advertiser ID is required'),
      otherwise: yup.string().optional(),
    }),
    metadata: yup.object().shape({
      yahooAdvertiserId: yup.string().when('channelCode', {
        is: 'YAHOO_DSP',
        then: yup.string().required('Yahoo Advertiser ID is required'),
        otherwise: yup.string().optional(),
      }),
      facebookPageId: yup.string().when('channelCode', {
        is: (val: string) => ['META_FACEBOOK', 'META_INSTAGRAM', 'META_ADS'].includes(val),
        then: yup.string().required('Facebook Page ID is required'),
        otherwise: yup.string().optional(),
      }),
      instagramAccountId: yup.string().when('channelCode', {
        is: (val: string) => ['META_INSTAGRAM', 'META_ADS'].includes(val),
        then: yup.string().required('Instagram Account ID is required'),
        otherwise: yup.string().optional(),
      }),
      snapAdAccount: yup.string().when('channelCode', {
        is: 'SNAPCHAT',
        then: yup.string().required('Ad Account ID is required'),
        otherwise: yup.string().optional(),
      }),
      snapProfileId: yup.string().when('channelCode', {
        is: 'SNAPCHAT',
        then: yup.string().required('Profile ID is required'),
        otherwise: yup.string().optional(),
      }),
    }),
  });

export const getCarterAccountSchema = () =>
  yup.object().shape({
    orgName: yup.string().optional(),
    adAccountId: yup.string().optional(),
    channelCode: yup.string().optional(),
    pixelId: yup.string().optional(),
    adAccountSecret: yup.string().optional(),
    brandIds: yup.array().when('allowAllBrands', {
      is: false,
      then: yup.array().min(1, 'At least one user must be selected').required(),
    }),
    metadata: yup.object().shape({
      yahooAdvertiserId: yup.string().optional(),
      facebookPageId: yup.string().optional(),
      instagramAccountId: yup.string().optional(),
      snapAdAccount: yup.string().optional(),
      snapProfileId: yup.string().optional(),
    }),
    seatId: yup.string().required('Seat ID is required'),
    seatDescription: yup.string().optional(),
  });
