import { unionBy } from 'lodash';
import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { StatusType, Wallet, WalletKind, WalletsQueryVariables } from 'types';
import WalletService from '@/services/wallet/wallet.service';

const useUnifiedCampaignWalletList = ({ invokeQuery, brandId }: { invokeQuery: boolean; brandId?: string }) => {
  const walletService = useMemo(() => new WalletService(), []);

  const [walletFilters, setWalletFilters] = useState<WalletsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      status: StatusType.Active,
      kinds: [WalletKind.Offsite],
      ...(brandId ? { advertiserId: brandId } : {}),
    },
  });

  const [list, setList] = useState<Array<Wallet>>([]);

  useEffect(() => {
    setList([]);
    setWalletFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        advertiserId: brandId,
      },
    }));
  }, [brandId]);

  const { data, isLoading, isValidating } = useSWR(
    invokeQuery ? { key: 'unifiedCampaignWalletList', filters: walletFilters, setList } : null,
    payload => walletService.getAllTypedWallets(payload.filters, { silent: true }),
    {
      onSuccess: response => {
        const list = (response?.wallets?.content as Wallet[]) ?? [];
        setList(prev => (walletFilters.page === 1 ? list : unionBy(prev, list, 'id')));
      },
    },
  );

  const handleSearch = (search?: string) => {
    setList([]);
    setWalletFilters(prev => ({
      ...prev,
      page: 1,
      filters: { ...prev.filters, search },
    }));
  };

  const handleScroll = () => {
    const totalRecords = Number(data?.wallets?.totalCount);
    const currentRecords = list?.length;
    if (currentRecords < totalRecords && !isLoading && !isValidating) {
      setWalletFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  const totalCount = useMemo(() => data?.wallets?.totalCount ?? 0, [data]);

  return {
    isLoading: isLoading || isValidating,
    list,
    totalCount,
    handleSearch,
    handleScroll,
  };
};

export default useUnifiedCampaignWalletList;
