import { PlatformScope, WalletKind } from 'types';
import ROUTES from '@/common/routes';

/* eslint-disable max-len */
export interface IOnFormComplete {
  (isComplete: boolean): void;
}

export const WalletEnums = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  WALLET_UPDATE: 'Wallet Updated Successfully!',
  WALLET_CREATE: 'Wallet Created Successfully!',
  WALLET_FUND_UPDATE: 'Successfully updated',
  WALLET_AMOUNT_TOOLTIP: 'The amount of dollars to be allocated to this wallet',
  WALLET_TYPE_TOOLTIP:
    'The Open Wallet can be used in any campaign by any advertiser. An advertiser-specific wallet is for single advertiser only.',
  WALLET_LIMIT_TOOLTIP:
    'Define access permissions for this wallet: Can it be used by all users or just selected teams? If it is advertiser-specific, only users associated with that advertiser should have access.',
  ADVERTISER_INFO: 'Can be selected multiple advertiser for the selected Parent advertiser',
  WALLET_SCHEDULE_BLOCKED:
    'Linked Ad Items start before the first contract request date. Wallet scheduling cannot be configured until ad item dates are updated.',
};

export const PENDING_OFFSITE_WALLET_CREATE_KEY = 'pendingOffsiteWalletCreate';
export const PENDING_OFFSITE_WALLET_FUND_KEY = 'pendingOffsiteWalletFund';
export const OFFSITE_STRIPE_SETUP_KEY = 'offsiteStripeSetup';

const OFFSITE_WALLET_SESSION_KEYS = [
  PENDING_OFFSITE_WALLET_CREATE_KEY,
  PENDING_OFFSITE_WALLET_FUND_KEY,
  OFFSITE_STRIPE_SETUP_KEY,
] as const;

export const clearOffsiteWalletSession = () => {
  OFFSITE_WALLET_SESSION_KEYS.forEach(key => sessionStorage.removeItem(key));
};

export interface WalletPaymentOption {
  label: string;
  value: string;
}

export interface AdvertiserMapping {
  label: string;
  value: {
    id: string;
    name: string;
  };
}

export const WalletTabs = {
  TEAMS: 'Teams',
  ARCHIVED: 'Archived Wallets',
  ONSITE_WALLET: 'On-Site Wallet',
  OFFSITE_WALLET: 'Unified Wallet',
  INVOICES: 'Invoices',
};

export const getWalletListRoute = (kind: WalletKind, platformScope: PlatformScope & { both?: boolean }) => {
  if (!platformScope.both) {
    return ROUTES.WALLET.BASE;
  }

  const tab = kind === WalletKind.Offsite ? WalletTabs.OFFSITE_WALLET : WalletTabs.ONSITE_WALLET;

  return `${ROUTES.WALLET.BASE}?tab=${encodeURIComponent(tab)}`;
};

export const getWalletDetailsRoute = (walletId: string) => `${ROUTES.WALLET.BASE}/${walletId}`;

export const getWalletBreadcrumbHref = ({
  isEditForm,
  walletId,
  walletKind,
  platformScope,
}: {
  isEditForm: boolean;
  walletId?: string;
  walletKind: WalletKind;
  platformScope: PlatformScope & { both?: boolean };
}) => {
  if (isEditForm && walletId) {
    return getWalletDetailsRoute(walletId);
  }

  return getWalletListRoute(walletKind, platformScope);
};

export const getAddWalletRoute = (currentTab: string, platformScope: PlatformScope & { both?: boolean }) => {
  if (!platformScope.both) {
    return ROUTES.WALLET.ADD_WALLET;
  }

  if (currentTab === WalletTabs.OFFSITE_WALLET) {
    return `${ROUTES.WALLET.ADD_WALLET}?kind=${WalletKind.Offsite}`;
  }

  if (currentTab === WalletTabs.ONSITE_WALLET) {
    return `${ROUTES.WALLET.ADD_WALLET}?kind=${WalletKind.Onsite}`;
  }

  return ROUTES.WALLET.ADD_WALLET;
};

export const AudienceTabs = {
  AUDIENCES: 'audiences',
  KEY_VALUE: 'key/values',
};

export const WalletDetailsTabs = {
  TRANSACTIONS: 'Transactions',
  AD_ITEMS: 'Ad Items',
  UNIFIED_CAMPAIGN: 'Unified Campaign',
  LEDGER: 'Ledger',
  LINKED: 'Linked Teams',
  SHARED_WALLET: 'Shared Wallet',
  BALANCE_AND_LIMIT: 'Balance & Limits',
};

export const WalletTabTitle = (tab: string) => {
  switch (tab) {
    case WalletTabs.TEAMS:
      return {
        title: 'Teams Management',
        buttonLabel: 'New Team',
        route: ROUTES.WALLET.ADD_TEAM,
      };
    case WalletTabs.ARCHIVED:
      return {
        title: 'Archived Wallets',
        buttonLabel: '',
        route: '',
      };
    default:
      return {
        title: 'Wallet Management',
        buttonLabel: 'New Wallet',
        route: ROUTES.WALLET.ADD_WALLET,
      };
  }
};
