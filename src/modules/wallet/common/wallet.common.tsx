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
  WALLET_AMOUNT_TOOLTIP: 'The amount of dollars to be allocated to this wallet',
  WALLET_TYPE_TOOLTIP:
    'The Open Wallet can be used in any campaign by any advertiser. An advertiser-specific wallet is for single advertiser only.',
  WALLET_LIMIT_TOOLTIP:
    'Define access permissions for this wallet: Can it be used by all users or just selected teams? If it is advertiser-specific, only users associated with that advertiser should have access.',
  ADVERTISER_INFO: 'Can be selected multiple advertiser for the selected Parent advertiser',
  WALLET_SCHEDULE_BLOCKED:
    'Linked Ad Items start before the first contract request date. Wallet scheduling cannot be configured until ad item dates are updated.',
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
  OFFSITE_WALLET: 'Off-Site Wallet',
  INVOICES: 'Invoices',
};

export const getWalletListRoute = (kind: WalletKind, platformScope: PlatformScope & { both?: boolean }) => {
  if (!platformScope.both) {
    return ROUTES.WALLET.BASE;
  }

  const tab =
    kind === WalletKind.Offsite ? WalletTabs.OFFSITE_WALLET.toLowerCase() : WalletTabs.ONSITE_WALLET.toLowerCase();

  return `${ROUTES.WALLET.BASE}?tab=${tab}`;
};

export const isOffsiteWalletTab = (tab: string) =>
  tab.replace(/\+/g, ' ').toLowerCase() === WalletTabs.OFFSITE_WALLET.toLowerCase();

export const getAddWalletRoute = (currentTab: string, platformScope: PlatformScope & { both?: boolean }) => {
  if (platformScope.both && isOffsiteWalletTab(currentTab)) {
    return `${ROUTES.WALLET.ADD_WALLET}?kind=${WalletKind.Offsite}`;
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
};

export const WalletTabTitle = (tab: string) => {
  switch (tab) {
    case 'teams':
      return {
        title: 'Teams Management',
        buttonLabel: 'New Team',
        route: ROUTES.WALLET.ADD_TEAM,
      };
    case 'archived+wallets':
    case 'archived wallets':
      return {
        title: 'Archived Wallets',
        buttonLabel: '',
        route: '',
      };
    case 'invoices':
      return {
        title: 'Invoices',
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

export const walletChartLines = [
  {
    dataKey: 'available',
    color: '#F77F00',
    activeDot: { r: 8 },
  },
  {
    dataKey: 'total',
    color: '#4895EF',
  },
];

export const WalletDatePickerCustomStyle = {
  '& .MuiInputBase-root': {
    height: '40px',
  },
};
