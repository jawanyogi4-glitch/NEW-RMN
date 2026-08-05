import unionBy from 'lodash/unionBy';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import type { TableFilterItem } from 'carter-dsl';
import { WalletFilters, WalletKind, WalletPaymentMethod, WalletsQueryVariables } from 'types';
import WalletService from '@/services/wallet/wallet.service';

export const WALLET_FILTER_ID = 'walletId';

type WalletOption = {
  label: string;
  value: string;
};

type UseInvoiceWalletFilterArgs = {
  cacheKey: string;
  kinds: WalletKind[];
  paymentMethods: WalletPaymentMethod[];
};

const useInvoiceWalletFilter = ({ cacheKey, kinds, paymentMethods }: UseInvoiceWalletFilterArgs) => {
  const walletService = useMemo(() => new WalletService(), []);
  const [walletsList, setWalletsList] = useState<WalletOption[]>([]);
  const [isWalletFilterOpen, setIsWalletFilterOpen] = useState(false);
  const kindsKey = kinds.join(',');
  const paymentMethodsKey = paymentMethods.join(',');

  const [walletQuery, setWalletQuery] = useState<WalletsQueryVariables>(() => ({
    page: 1,
    pageSize: 10,
    sort: '+name',
    filters: {
      kinds,
      paymentMethods,
    },
  }));
  const walletQueryRef = useRef(walletQuery);
  walletQueryRef.current = walletQuery;

  useEffect(() => {
    setWalletQuery(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        kinds,
        paymentMethods,
        search: undefined,
      } as WalletFilters,
    }));
    setWalletsList([]);
  }, [kindsKey, paymentMethodsKey]);

  const {
    data: walletsData,
    isLoading: isWalletsLoading,
    isValidating: isWalletsValidating,
  } = useSWR(
    isWalletFilterOpen ? { key: cacheKey, vars: walletQuery } : null,
    async payload => {
      const response = await walletService.getAllTypedWallets(payload.vars, { silent: true });
      return { vars: payload.vars, response };
    },
    {
      onSuccess: result => {
        if (!result?.response?.wallets) return;
        if (JSON.stringify(result.vars) !== JSON.stringify(walletQueryRef.current)) return;

        const page = Number(result.vars.page) || 1;
        const formatted =
          result.response.wallets?.content?.map(item => ({
            label: String(item?.name),
            value: String(item?.id),
          })) ?? [];
        setWalletsList(prev => (page === 1 ? formatted : unionBy(prev, formatted, 'value')));
      },
    },
  );

  const handleWalletSearch = useCallback((search: string) => {
    setWalletQuery(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search: search || undefined,
      },
    }));
  }, []);

  const handleWalletLoadMore = useCallback(() => {
    const totalCount = Number(walletsData?.response?.wallets?.totalCount);
    if (totalCount > walletsList.length) {
      setWalletQuery(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  }, [walletsData?.response?.wallets?.totalCount, walletsList.length]);

  const walletFilterItem = useMemo<TableFilterItem>(
    () => ({
      id: WALLET_FILTER_ID,
      label: 'Wallet',
      selectionMode: 'single',
      list: {
        options: walletsList,
        totalCount: walletsData?.response?.wallets?.totalCount ?? undefined,
        loading: isWalletsLoading || isWalletsValidating,
        search: {
          enabled: true,
          placeholder: 'Search wallets',
          onSearch: handleWalletSearch,
        },
        onOpen: () => setIsWalletFilterOpen(true),
        onLoadMore: handleWalletLoadMore,
      },
    }),
    [
      walletsList,
      walletsData?.response?.wallets?.totalCount,
      isWalletsLoading,
      isWalletsValidating,
      handleWalletSearch,
      handleWalletLoadMore,
    ],
  );

  return { walletFilterItem };
};

export default useInvoiceWalletFilter;
