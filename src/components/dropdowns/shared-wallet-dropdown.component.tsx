import unionBy from 'lodash/unionBy';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { SectionType, SharedWalletsQueryVariables } from 'types';
import { PriorityFilters, PriorityFiltersProps } from 'shyftlabs-dsl';
import { SelectList } from '@/types/common';
import WalletService from '@/services/wallet/wallet.service';

type ISharedWalletDropdown<Type> = Omit<
  PriorityFiltersProps<Type, 'single'>,
  'placeholder' | 'options' | 'loading' | 'onSearch' | 'onFocus' | 'onBlur' | 'onScroll'
> & { section?: SectionType; campaignId?: string };

const SharedWalletDropdown = <Type,>(props: ISharedWalletDropdown<Type>) => {
  const { section = SectionType.Campaign, campaignId, ...restProps } = props;
  const walletService = useMemo(() => new WalletService(), []);

  const [sharedWalletList, setSharedWalletList] = useState<Array<SelectList>>([]);

  const [sharedWalletFilters, setSharedWalletFilters] = useState<SharedWalletsQueryVariables>({
    page: 1,
  });

  const { data, isLoading, isValidating } = useSWR(
    { key: 'shared-wallet-dropdown-list', filters: sharedWalletFilters, section, campaignId, setSharedWalletList },
    payload =>
      walletService.getSharedWallets(
        {
          ...payload.filters,
          filters: { ...payload.filters.filters, section: payload.section, campaignId: payload.campaignId },
          pageSize: 10,
          sort: '+name',
        },
        { silent: true },
      ),
    {
      onSuccess: response => {
        const formattedList =
          response?.sharedWallets?.content.map(item => ({
            label: item?.name as string,
            value: item?.id as string,
          })) ?? [];

        setSharedWalletList(prev =>
          sharedWalletFilters.page === 1 ? formattedList : unionBy(prev, formattedList, 'value'),
        );
      },
    },
  );

  const handleSearch = (search?: string) => {
    setSharedWalletFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleScroll = () => {
    if (Number(data?.sharedWallets.totalCount) > sharedWalletList.length) {
      setSharedWalletFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return (
    <PriorityFilters
      loading={isLoading || isValidating}
      placeholder="Shared Wallet"
      fallback="All Shared Wallets"
      options={sharedWalletList}
      onSearch={handleSearch}
      onScroll={handleScroll}
      testId={restProps.testId}
      searchInputProps={{
        'data-testid': 'shared-wallet-filter-first',
      }}
      clearButtonProps={{
        'data-testid': 'shared-wallet-filter-last',
      }}
      {...restProps}
    />
  );
};

export default SharedWalletDropdown;
