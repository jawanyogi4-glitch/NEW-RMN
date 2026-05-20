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
  WALLET: 'Wallet',
  INVOICES: 'Invoices',
};

export const AudienceTabs = {
  AUDIENCES: 'audiences',
  KEY_VALUE: 'key/values',
};

export const WalletDetailsTabs = {
  TRANSACTIONS: 'Transactions',
  AD_ITEMS: 'Ad Items',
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
