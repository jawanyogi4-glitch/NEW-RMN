import { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { StatusType, WalletKind, WalletRequest, WalletRequestsQueryVariables } from 'types';
import { DataTable, SearchInput, ColumnToggle } from 'shyftlabs-dsl';
import { Dialog } from '@/lib/material-ui';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import WalletService from '@/services/wallet/wallet.service';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import styles from '../../styles/fund-approval/fund-request.module.scss';
import { getWalletRequestsColumn } from '../../helpers/wallet-column.helper';
import WalletApprovalDialog from './dialogs/approval-dialog.component';
import WalletDeclineDialog from './dialogs/decline-dialog.component';
import WalletDeclineDescDialog from './dialogs/decline-desc-dialog.component';

interface IFundRequest {
  isArchived?: boolean;
  kinds: Array<WalletKind>;
  handleRequestUpdate?: () => void;
}

const FundRequest: React.FC<IFundRequest> = props => {
  const { isArchived, kinds, handleRequestUpdate } = props;
  const walletService = useMemo(() => new WalletService(), []);
  const { showAlert } = useAlert();
  const { enableColumnHiding } = useConfigs();
  const selectedWallet = useRef<WalletRequest>();
  const [dialogType, setDialogType] = useState<'approve' | 'decline' | 'decline_desc' | undefined>();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const [walletRequestFilters, setWalletRequestFilters] = useState<WalletRequestsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllRequests,
  } = useSWR({ key: 'wallet-requests', walletRequestFilters, isArchived, kinds }, payload =>
    walletService.getWalletRequests(
      {
        ...payload.walletRequestFilters,
        filters: {
          ...payload.walletRequestFilters.filters,
          kinds: payload.kinds,
          archived: payload.isArchived,
        },
      },
      { silent: true },
    ),
  );

  const handleDialogClose = () => {
    selectedWallet.current = undefined;
    setDialogType(undefined);
  };

  const handleWalletApprove = async () => {
    setDialogType(undefined);
    const response = await walletService.updateWalletRequestById({
      id: selectedWallet.current?.id as string,
      status: StatusType.Active,
    });
    if (response?.approveWalletRequest?.id) {
      showAlert('Request Approved successfully !', AlertVariant.SUCCESS);
    }
    getAllRequests();
    if (handleRequestUpdate) {
      handleRequestUpdate();
    }
  };

  const handleWalletDecline = async (rejectReason?: string) => {
    setDialogType(undefined);
    const response = await walletService.updateWalletRequestById({
      id: selectedWallet.current?.id as string,
      status: StatusType.Denied,
      comment: rejectReason,
    });
    if (response?.approveWalletRequest?.id) {
      showAlert('Request Denied successfully !', AlertVariant.SUCCESS);
    }
    getAllRequests();
    if (handleRequestUpdate) {
      handleRequestUpdate();
    }
  };

  const handleWalletDialogDisplay = (row: WalletRequest, mode: 'approve' | 'decline' | 'decline_desc') => {
    selectedWallet.current = row;
    setDialogType(mode);
  };

  const triggerContractDownload = (fileId: string) => {
    walletService.triggerWalletDownloadBySignedURL({ fileId });
  };

  const clearAllFilters = () => {
    setWalletRequestFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search: '',
      },
    }));
  };

  const hasAnySelections = () => {
    return walletRequestFilters.filters?.search && walletRequestFilters.filters.search.trim() !== '';
  };

  const columns = getWalletRequestsColumn({ isArchived, triggerContractDownload, handleWalletDialogDisplay });

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchInput
          placeholder="Search for Wallet/Contract Name"
          data-testid="fund-search-wallet"
          initialValue={walletRequestFilters.filters?.search ?? ''}
          onSearch={search => {
            setWalletRequestFilters(prev => ({
              ...prev,
              page: 1,
              filters: {
                ...prev.filters,
                search,
              },
            }));
          }}
        />
        <div className={styles.actions}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {hasAnySelections() && <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />}
        </div>
      </div>

      <DataTable
        data={(data?.walletRequests?.content as WalletRequest[]) || []}
        columns={columns}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        // fallback={{
        //   title: 'No Requests Found',
        //   description: 'No wallet requests available',
        // }}
        pagination={{
          pageNo: Number(walletRequestFilters.page),
          pageSize: Number(walletRequestFilters.pageSize),
          totalCount: Number(data?.walletRequests?.totalCount),
        }}
        loading={isLoading || isValidating}
        onPaginationChange={(page, pageSize) => {
          setWalletRequestFilters(prev => ({
            ...prev,
            page,
            pageSize,
          }));
        }}
      />

      <Dialog open={dialogType === 'approve'} onClose={handleDialogClose} maxWidth="xs">
        <WalletApprovalDialog
          wallet={selectedWallet.current}
          handleDialogClose={handleDialogClose}
          handleWalletApprove={handleWalletApprove}
        />
      </Dialog>
      <Dialog open={dialogType === 'decline'} onClose={handleDialogClose}>
        <WalletDeclineDialog
          wallet={selectedWallet.current}
          handleDialogClose={handleDialogClose}
          handleWalletDecline={handleWalletDecline}
        />
      </Dialog>
      <Dialog open={dialogType === 'decline_desc'} onClose={handleDialogClose}>
        <WalletDeclineDescDialog wallet={selectedWallet.current} handleDialogClose={handleDialogClose} />
      </Dialog>
    </div>
  );
};

export default FundRequest;
