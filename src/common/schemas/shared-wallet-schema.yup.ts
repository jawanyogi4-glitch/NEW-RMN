import * as Yup from 'yup';

const MESSAGE = {
  NAME: 'Please enter shared wallet name',
  WALLET_ID: 'Wallet ID is required',
  AD_ITEM_IDS: 'At least two ad item must be selected',
  STATUS: 'Status is required',
  AT_LEAST_ONE_WALLET: 'At least one wallet must be selected',
  NAME_MIN_LENGTH: 'Name must be at least 1 character',
};

export const SharedWalletDetailFormSchema = Yup.object().shape({
  sharedWallets: Yup.array()
    .of(
      Yup.object().shape({
        name: Yup.string().required(MESSAGE.NAME).min(1, MESSAGE.NAME_MIN_LENGTH),
        walletId: Yup.string().required(MESSAGE.WALLET_ID),
        adItemIds: Yup.array().of(Yup.number()).min(1, MESSAGE.AD_ITEM_IDS),
        status: Yup.string().required(MESSAGE.STATUS),
      }),
    )
    .min(1, MESSAGE.AT_LEAST_ONE_WALLET),
});

export const createSharedWalletSchema = Yup.object().shape({
  name: Yup.string().required('Please enter shared wallet name'),
  adItemIds: Yup.array().min(1, 'At least 1 Ad Item is required').required('At least 1 Ad Item is required'),
});

export const updateSharedWalletSchema = Yup.object().shape({
  name: Yup.string().required('Please enter shared wallet name'),
  adItemIds: Yup.array(),
});
