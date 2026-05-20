import { EligibleSharedWalletMapping, SectionType, SharedWallet, SharedWalletFilters } from 'types';
import { Button as CarterButton } from 'shyftlabs-dsl';
import { DataTable, PriorityFilters, ColumnToggle, SearchInput } from 'shyftlabs-dsl';
import { Dialog, Drawer } from '@/lib/material-ui';
import { PARTIAL_STATUS_OPTIONS } from '@/common/picker-options';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import CreateSharedWallet from '@/modules/wallet-details/components/create-shared-wallet/create-shared-wallet.component';
import SharedWalletDetails from '@/modules/wallet-details/components/wallet-drawers/shared-wallet-details/shared-wallet-details.component';
import SharedWalletDialog from '@/modules/campaign-details/component/create-shared-wallet-dialog/shared-wallet-dialog.component';
import ClearAllFilter from '../clear-all-filter/clear-all-filter.component';
import { useSharedWalletTabHelper, VisibleDialogType } from './shared-wallet-table.helper';
import styles from './shared-wallet-table.module.scss';
interface ISharedWalletTableProps {
  ids: Partial<Record<'walletId' | 'campaignId', string>>;
  isWalletSection?: boolean;
  isEditAllowed?: boolean;
  isCreateNewButtonVisible?: boolean;
  className?: string;
  listFilters?: SharedWalletFilters;
  eligibleWallets?: Array<EligibleSharedWalletMapping>;
  onActionComplete?: (action: VisibleDialogType) => void;
}

const SharedWalletTable = ({
  ids = {},
  isWalletSection = false,
  isCreateNewButtonVisible = false,
  isEditAllowed = false,
  eligibleWallets = [],
  className,
  listFilters,
  onActionComplete,
}: ISharedWalletTableProps) => {
  const { enableColumnHiding } = useConfigs();
  const { filters, table, sharedWalletId, sharedWallet, dialog } = useSharedWalletTabHelper({
    additionalFilters: listFilters,
    isEditAllowed,
    isWalletSection,
    onActionComplete,
  });

  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  return (
    <div className={`${styles.shared_wallet_table} ${className || ''}`}>
      <div className={styles.shared_wallet_table_header}>
        <div className={styles.shared_wallet_table_filters}>
          <SearchInput
            key="search-shared-wallets"
            placeholder="Search for Shared Wallets"
            type="text"
            onSearch={filters.handleSearch}
          />
          <PriorityFilters
            placeholder="Status"
            mode="single"
            key={`status-${filters.key}`}
            options={PARTIAL_STATUS_OPTIONS}
            onChange={selected => filters.handleStatus(selected?.value)}
          />
        </div>
        <div className={styles.shared_wallet_table_actions}>
          <ColumnToggle
            columns={table.columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          <ClearAllFilter isVisible={filters.hasAnyApplied} onClick={filters.resetFilters} />

          {isCreateNewButtonVisible && (
            <CarterButton
              label="Create New Shared Wallet"
              variant="tertiary"
              onClick={dialog.showCreateSharedWalletDialog}
            />
          )}
        </div>
      </div>

      <DataTable
        data={table.list as Array<SharedWallet>}
        pagination={table.pagination}
        loading={table.loading}
        columns={table.columns}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        onPaginationChange={table.handlePagination}
      />

      <Dialog
        open={[VisibleDialogType.Create, VisibleDialogType.Edit, VisibleDialogType.Enable].includes(
          dialog.visibleType as VisibleDialogType,
        )}
        maxWidth="md"
        fullWidth
        onClose={dialog.handleClose}
      >
        <CreateSharedWallet
          onClose={dialog.handleClose}
          onApply={dialog.handleApply}
          ids={{
            sharedWalletId,
            walletId: sharedWallet?.walletId as string,
            campaignId: sharedWallet?.campaignId as string,
            ...ids,
          }}
          sectionType={isWalletSection ? SectionType.Wallet : SectionType.Campaign}
          mode={
            dialog.visibleType === VisibleDialogType.Edit
              ? 'edit'
              : dialog.visibleType === VisibleDialogType.Enable
              ? 'enable'
              : undefined
          }
        />
      </Dialog>

      <Dialog
        open={dialog.visibleType === VisibleDialogType.CreateFromCampaign}
        onClose={dialog.handleClose}
        maxWidth="md"
      >
        <SharedWalletDialog
          onClose={dialog.handleClose}
          onComplete={() => {
            dialog.handleApply();
            if (onActionComplete) {
              onActionComplete(VisibleDialogType.CreateFromCampaign);
            }
          }}
          eligibleWallets={eligibleWallets ?? []}
        />
      </Dialog>

      <Drawer open={dialog.visibleType === VisibleDialogType.Details} anchor="right" onClose={dialog.handleClose}>
        <SharedWalletDetails
          onClose={dialog.handleClose}
          sharedWalletId={sharedWalletId as string}
          showParentWalletRedirection={!isWalletSection}
        />
      </Drawer>
    </div>
  );
};

export default SharedWalletTable;
