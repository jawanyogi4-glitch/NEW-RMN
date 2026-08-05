import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Table, Typography, type TablePaginationState } from 'carter-dsl';
import { SharedWalletHistory, SharedWalletHistoryQueryVariables } from 'types';
import WalletService from '@/services/wallet/wallet.service';
import { getTransactionLogColumns } from '../helpers/shared-wallet-details-drawer.helper';

interface ISharedWalletTransactionLogsTab {
  sharedWalletId: string;
}

const SharedWalletTransactionLogsTab: React.FC<ISharedWalletTransactionLogsTab> = ({ sharedWalletId }) => {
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

  const columns = getTransactionLogColumns();

  const handlePaginationChange = (next: TablePaginationState) => {
    setHistoryFilters(prev => ({
      ...prev,
      page: next.pageNo,
      pageSize: next.pageSize,
    }));
  };

  return (
    <Table
      loading={isLoading || isValidating}
      columns={columns}
      data={(data?.sharedWalletHistory?.content as SharedWalletHistory[]) ?? []}
      fixedColumns={{ left: 1 }}
      tableTitle={({ totalCount }) => <Typography>{`Transactions Found: ${totalCount}`}</Typography>}
      pagination={{
        pageNo: historyFilters.page ?? 1,
        pageSize: historyFilters.pageSize ?? 10,
        totalCount: Number(data?.sharedWalletHistory?.totalCount),
      }}
      onPaginationChange={handlePaginationChange}
    />
  );
};

export default SharedWalletTransactionLogsTab;
