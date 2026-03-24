import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { SharedWalletHistory, SharedWalletHistoryQueryVariables } from 'types';
import { DataTable } from 'shyftlabs-dsl';
import WalletService from '@/services/wallet/wallet.service';
import { getSharedWalletTransactionLogColumns } from '@/modules/wallet-details/helper/shared-wallet.helper';

interface ISharedWalletHistory {
  sharedWalletId: string;
}

const SharedWalletTransactionLogs: React.FC<ISharedWalletHistory> = props => {
  const { sharedWalletId } = props;
  const walletService = useMemo(() => new WalletService(), []);
  const [historyFilters, setHistoryFilters] = useState<SharedWalletHistoryQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      sharedWalletId,
    },
  });

  const { data, isLoading, isValidating } = useSWR({ key: 'wallet-history', historyFilters }, payload =>
    walletService.getSharedWalletHistory(payload.historyFilters, { silent: true }),
  );

  const columns = getSharedWalletTransactionLogColumns();

  return (
    <DataTable
      loading={isLoading || isValidating}
      columns={columns}
      data={(data?.sharedWalletHistory?.content as SharedWalletHistory[]) ?? []}
      fixedColumns={{ left: 1, right: 0 }}
      enableColumnHiding={false}
      pagination={{
        pageNo: historyFilters?.page ?? 1,
        pageSize: historyFilters.pageSize ?? 10,
        totalCount: Number(data?.sharedWalletHistory?.totalCount),
      }}
      onPaginationChange={(page, pageSize) =>
        setHistoryFilters(prev => ({
          ...prev,
          page,
          pageSize,
        }))
      }
    />
  );
};

export default SharedWalletTransactionLogs;
