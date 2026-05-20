import unionBy from 'lodash/unionBy';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { WalletFilters, WalletsQueryVariables } from 'types';
import { PriorityFilters, PriorityFiltersProps } from 'shyftlabs-dsl';
import { SelectList } from '@/types/common';
import WalletService from '@/services/wallet/wallet.service';

interface WalletListFetcherArg {
  key: string;
  vars: WalletsQueryVariables;
}

interface IWalletDropdown<Type> {
  listFilters?: WalletFilters;
  dropdownOptions: Omit<
    PriorityFiltersProps<Type, 'single'>,
    'placeholder' | 'options' | 'loading' | 'onSearch' | 'onFocus' | 'onBlur' | 'onScroll'
  >;
}

const WalletDropdown = <Type,>(props: IWalletDropdown<Type>) => {
  const { dropdownOptions, listFilters = {} } = props;
  const walletService = useMemo(() => new WalletService(), []);

  const [walletsList, setWalletsList] = useState<Array<SelectList>>([]);
  const [isFocused, setIsFocused] = useState(false);

  const [walletQuery, setWalletQuery] = useState<WalletsQueryVariables>(() => ({
    page: 1,
    pageSize: 10,
    sort: '+name',
    filters: {
      ...listFilters,
    },
  }));

  const walletQueryRef = useRef(walletQuery);
  walletQueryRef.current = walletQuery;

  const { data, isLoading, isValidating, mutate } = useSWR(
    { key: 'wallets-list-for-dropdown', vars: walletQuery },
    async (payload: WalletListFetcherArg) => {
      const response = await walletService.getAllTypedWallets(payload.vars, { silent: true });
      return { vars: payload.vars, response };
    },
    {
      isPaused: () => !isFocused,
      onSuccess: result => {
        if (!result?.response?.wallets) {
          return;
        }
        if (JSON.stringify(result.vars) !== JSON.stringify(walletQueryRef.current)) {
          return;
        }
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

  useLayoutEffect(() => {
    if (!isFocused) {
      return;
    }
    void mutate();
  }, [isFocused, mutate]);

  const handleSearch = (search?: string) => {
    setWalletQuery(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        ...listFilters,
        search,
      },
    }));
  };

  const handleScroll = () => {
    const totalCount = Number(data?.response?.wallets?.totalCount);
    if (totalCount > walletsList.length) {
      setWalletQuery(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return (
    <PriorityFilters
      loading={isLoading || isValidating}
      placeholder="Wallet"
      fallback="All Wallets"
      options={walletsList}
      onSearch={handleSearch}
      onScroll={handleScroll}
      onFocus={() => {
        setIsFocused(true);
      }}
      onBlur={() => {
        setIsFocused(false);
      }}
      {...dropdownOptions}
    />
  );
};

export default WalletDropdown;
