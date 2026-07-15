import unionBy from 'lodash/unionBy';

export const encodePaymentParams = (params: { walletId: string; amount: number }): string =>
  btoa(JSON.stringify(params));

export const decodePaymentParams = (data?: string): { walletId: string; amount: string } => {
  try {
    if (data) {
      const parsed = JSON.parse(atob(data));
      return { walletId: String(parsed.walletId || ''), amount: String(parsed.amount || 0) };
    }
  } catch {}
  return { walletId: '', amount: '0' };
};
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { StatusType, Wallet, WalletPaymentMethod, WalletsQueryVariables } from 'types';
import WalletService from '@/services/wallet/wallet.service';

export const useManageFundWallet = (
  options: Omit<WalletsQueryVariables, 'page' | 'pageSize'>,
  methodType?: string,
  isPublisher?: boolean,
) => {
  const walletService = useMemo(() => new WalletService(), []);

  const [activePage, setActivePage] = useState<number>(1);
  const [searchText, setSearchText] = useState<string>();

  const [walletList, setWalletList] = useState<Wallet[] | undefined>([]);

  const { data, isLoading } = useSWR(
    { key: 'walletList', ...options, page: activePage, search: searchText, setWalletList },
    payload => {
      const getMethodType = () => {
        if (methodType) {
          return [methodType, 'NONE'];
        } else if (isPublisher && !methodType) {
          return [];
        } else {
          return ['NONE', WalletPaymentMethod.Contract];
        }
      };
      return walletService.getAllTypedWallets(
        {
          page: payload.page,
          pageSize: 20,
          filters: {
            ...payload.filters,
            status: StatusType.Active,
            search: payload.search,
            ...(methodType && { paymentMethods: getMethodType() }),
          },
          sort: payload.sort,
        },
        { silent: true },
      );
    },
    {
      onSuccess: res => {
        const list = (res?.wallets?.content as Wallet[]) ?? [];
        setWalletList(prev => (activePage === 1 ? list : unionBy(prev, list, 'id')));
      },
    },
  );

  const handleSearch = (text: string) => {
    setActivePage(1);
    setSearchText(text);
  };

  const hasNextPage = Number(data?.wallets.totalCount) > Number(walletList?.length);

  const handleScroll = () => {
    const totalRecords = Number(data?.wallets.totalCount);
    const currentRecords = Number(walletList?.length);
    if (!isLoading && currentRecords < totalRecords) {
      setActivePage(prev => prev + 1);
    }
  };

  return {
    walletList,
    isLoading,
    handleSearch,
    handleScroll,
    hasNextPage,
  };
};
