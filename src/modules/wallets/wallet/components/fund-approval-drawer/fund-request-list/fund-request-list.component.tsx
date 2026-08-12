import React, { ChangeEventHandler, useCallback, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import {
  SearchField,
  Table,
  TableColumnVisibility,
  Typography,
  showSnackbar,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import { StatusType, WalletKind, WalletRequest, WalletRequestsQueryVariables } from 'types';
import WalletService from '@/services/wallet/wallet.service';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { showCarterDialog } from '@/redux/actions';
import { CheckIcon, CloseCircleIcon } from '@/lib/icons';
import { getFundRequestColumns } from '../../../helper/fund-request.helper';
import { APPROVE_ACTION_ID, ApproveFundRequestContent } from '../dialogs/approve-fund-request.dialog';
import { DECLINE_ACTION_ID, DeclineFundRequestContent } from '../dialogs/decline-fund-request.dialog';
import { DeclineDescFundRequestContent } from '../dialogs/decline-desc-fund-request.dialog';
import styles from './fund-request-list.module.scss';

interface IFundRequest {
  isArchived?: boolean;
  kinds: Array<WalletKind>;
  handleRequestUpdate?: () => void;
}

const FundRequestList: React.FC<IFundRequest> = props => {
  const { isArchived, kinds, handleRequestUpdate } = props;
  const walletService = useMemo(() => new WalletService(), []);
  const tableRef = useRef<TableRef<WalletRequest>>(null);
  const { enableColumnHiding } = useConfigs();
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

  const refreshRequests = useCallback(() => {
    getAllRequests();
    handleRequestUpdate?.();
  }, [getAllRequests, handleRequestUpdate]);

  const handleWalletApprove = useCallback(
    async (wallet: WalletRequest) => {
      const response = await walletService.updateWalletRequestById({
        id: wallet.id as string,
        status: StatusType.Active,
      });
      if (response?.approveWalletRequest?.id) {
        showSnackbar({ message: 'Request Approved successfully!', type: 'success' });
      }
      refreshRequests();
    },
    [walletService, refreshRequests],
  );

  const handleWalletDecline = useCallback(
    async (wallet: WalletRequest, rejectReason?: string) => {
      const response = await walletService.updateWalletRequestById({
        id: wallet.id as string,
        status: StatusType.Denied,
        comment: rejectReason,
      });
      if (response?.approveWalletRequest?.id) {
        showSnackbar({ message: 'Request Denied successfully!', type: 'success' });
      }
      refreshRequests();
    },
    [walletService, refreshRequests],
  );

  const handleWalletDialogDisplay = useCallback(
    (row: WalletRequest, mode: 'approve' | 'decline' | 'decline_desc') => {
      if (mode === 'approve') {
        showCarterDialog({
          title: 'Approving Fund Request',
          description:
            'This Request will be approved and the stated amount will be added to the Wallet. Do you wish to approve it?',
          variant: 'success',
          icon: <CheckIcon />,
          Content: ApproveFundRequestContent,
          contentProps: { pendingBalance: row.pendingBalance },
          actions: [
            { id: 'cancel', children: 'Cancel', variant: 'secondary' },
            {
              id: APPROVE_ACTION_ID,
              testId: 'approve-fund-button',
              children: 'Yes, Approve',
              variant: 'primary',
              disabled: true,
              onClick: () => handleWalletApprove(row),
            },
          ],
        });
        return;
      }

      if (mode === 'decline') {
        showCarterDialog({
          title: 'Declining Fund Request',
          description: 'Provide a reason for declining this fund request.',
          variant: 'error',
          icon: <CloseCircleIcon />,
          Content: DeclineFundRequestContent,
          contentProps: {
            onDecline: (reason?: string) => handleWalletDecline(row, reason),
          },
          actions: [
            {
              id: 'decline-without-comment',
              children: 'Decline without comment',
              variant: 'tertiary',
              onClick: () => handleWalletDecline(row),
            },
            {
              id: DECLINE_ACTION_ID,
              children: 'Decline Request',
              variant: 'primary',
              color: 'negative',
              disabled: true,
            },
          ],
        });
        return;
      }

      showCarterDialog({
        title: 'Funding Request Denied',
        Content: DeclineDescFundRequestContent,
        contentProps: { comment: row.comment },
        actions: [{ id: 'close', children: 'Close', variant: 'secondary' }],
      });
    },
    [handleWalletApprove, handleWalletDecline],
  );

  const triggerContractDownload = useCallback(
    (fileId: string) => {
      walletService.triggerWalletDownloadBySignedURL({ fileId });
    },
    [walletService],
  );

  const columns = useMemo(
    () => getFundRequestColumns({ isArchived, triggerContractDownload, handleWalletDialogDisplay }),
    [isArchived, triggerContractDownload, handleWalletDialogDisplay],
  );

  const handleSearchChange = useCallback<ChangeEventHandler<HTMLInputElement>>(event => {
    const search = event.target.value.trim();
    setWalletRequestFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  }, []);

  const handlePaginationChange = (next: TablePaginationState) => {
    setWalletRequestFilters(prev => ({
      ...prev,
      page: next.pageNo,
      pageSize: next.pageSize,
    }));
  };

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="fund-search-wallet"
          placeholder="Search for Wallet"
          defaultValue={walletRequestFilters.filters?.search ?? ''}
          debounceMs={1000}
          onChange={handleSearchChange}
        />
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
        </div>
      </div>

      <Table
        ref={tableRef}
        columns={columns}
        tableTitle={({ totalCount }) => <Typography>{`Requests Found: ${totalCount || '--'}`}</Typography>}
        fixedColumns={{ right: 1 }}
        pagination={{
          pageNo: Number(walletRequestFilters.page),
          pageSize: Number(walletRequestFilters.pageSize),
          totalCount: Number(data?.walletRequests?.totalCount),
        }}
        loading={isLoading || isValidating}
        data={(data?.walletRequests?.content as WalletRequest[]) || []}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default FundRequestList;
