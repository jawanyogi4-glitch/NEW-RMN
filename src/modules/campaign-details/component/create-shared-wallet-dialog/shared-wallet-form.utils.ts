import { FormikProps } from 'formik';
import {
  BulkCreateSharedWalletsMutationVariables,
  EligibleSharedWalletMapping,
  SectionType,
  SharedWalletInput,
  StatusType,
} from 'types';

export type SharedWalletDialogFormValues = BulkCreateSharedWalletsMutationVariables & {
  sharedWallets: Array<SharedWalletInput>;
};

export const buildInitialFormValues = (
  eligibleWallets: EligibleSharedWalletMapping[],
): SharedWalletDialogFormValues => ({
  sharedWallets: eligibleWallets.map(wallet => ({
    name: '',
    walletId: wallet.walletId ?? '',
    adItemIds: [],
    status: StatusType.Active,
  })),
  sectionType: SectionType.Campaign,
});

export const getSelectedAdItemsMap = (sharedWallets: Array<SharedWalletInput>): Record<string, boolean> => {
  const map: Record<string, boolean> = {};
  sharedWallets.forEach(wallet => {
    wallet.adItemIds.forEach(id => {
      map[id] = true;
    });
  });
  return map;
};

const findWalletIndexForAdItem = (
  sharedWallets: Array<SharedWalletInput>,
  eligibleWallets: EligibleSharedWalletMapping[],
  adItemId: string,
): number => {
  const eligibleWallet = eligibleWallets.find(w => w.adItemMapping?.some(item => item?.id === adItemId));
  if (!eligibleWallet?.walletId) return -1;
  return sharedWallets.findIndex(w => w.walletId === eligibleWallet.walletId);
};

export const updateAdItemSelection = (
  formik: FormikProps<SharedWalletDialogFormValues>,
  eligibleWallets: EligibleSharedWalletMapping[],
  adItemId: string,
  selected: boolean,
) => {
  const walletIndex = findWalletIndexForAdItem(formik.values.sharedWallets, eligibleWallets, adItemId);
  if (walletIndex < 0) return;

  const currentIds = formik.values.sharedWallets[walletIndex].adItemIds;
  let updatedIds = currentIds;
  if (selected) {
    if (!currentIds.includes(adItemId)) {
      updatedIds = [...currentIds, adItemId];
    }
  } else {
    updatedIds = currentIds.filter(id => id !== adItemId);
  }

  formik.setFieldValue(`sharedWallets.${walletIndex}.adItemIds`, updatedIds);
};

export const getSelectedEligibleWallets = (
  eligibleWallets: EligibleSharedWalletMapping[],
  sharedWallets: Array<SharedWalletInput>,
): EligibleSharedWalletMapping[] =>
  eligibleWallets.filter(wallet => {
    const formWallet = sharedWallets.find(w => w.walletId === wallet.walletId);
    return (formWallet?.adItemIds.length ?? 0) > 0;
  });

export const hasAnySelection = (sharedWallets: Array<SharedWalletInput>): boolean =>
  sharedWallets.some(wallet => wallet.adItemIds.length > 0);

export const hasValidSelection = (
  eligibleWallets: EligibleSharedWalletMapping[],
  sharedWallets: Array<SharedWalletInput>,
): boolean => {
  const walletsWithSelection = getSelectedEligibleWallets(eligibleWallets, sharedWallets);
  if (walletsWithSelection.length === 0) return false;

  return walletsWithSelection.every(wallet => {
    const formWallet = sharedWallets.find(w => w.walletId === wallet.walletId);
    return (formWallet?.adItemIds.length ?? 0) >= 1;
  });
};

export const getSubmitPayload = (values: SharedWalletDialogFormValues): BulkCreateSharedWalletsMutationVariables => ({
  sectionType: values.sectionType,
  sharedWallets: values.sharedWallets.filter(wallet => wallet.adItemIds.length > 0),
});

export const pruneToSelectedWallets = (values: SharedWalletDialogFormValues): SharedWalletDialogFormValues => ({
  ...values,
  sharedWallets: values.sharedWallets.filter(wallet => wallet.adItemIds.length > 0),
});

/** Re-adds wallets removed by prune so selection step can toggle any eligible wallet again. */
export const restoreAllEligibleWallets = (
  values: SharedWalletDialogFormValues,
  eligibleWallets: EligibleSharedWalletMapping[],
): SharedWalletDialogFormValues => ({
  ...values,
  sharedWallets: eligibleWallets.map(wallet => {
    const existing = values.sharedWallets.find(w => w.walletId === wallet.walletId);
    return (
      existing ?? {
        name: '',
        walletId: wallet.walletId ?? '',
        adItemIds: [],
        status: StatusType.Active,
      }
    );
  }),
});
