import { useRouter } from 'next/router';
import useSWR from 'swr';
import React, { useMemo, useState } from 'react';
import { CcInvoice } from 'types';
import { ColumnToggle, DataTable, SearchInput } from 'shyftlabs-dsl';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import { triggerDownloadByURL } from '@/common/helpers';
import { getSortBy } from '@/common/data-table.helper';
import WalletDropdown from '@/components/dropdowns/wallet-dropdown.component';
import InvoicesService from '@/services/wallet/invoices.services';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import DateRangeFilter from '@/components/date-range-filter/DateRangeFilter.component';
import { DATE_FORMAT } from '@/common/constants';
import { createFilterManager } from '@/common/helpers/filter-helper';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { getWalletInvoicesColumns } from '../../helpers/wallet-invoices.helper';
import styles from './wallet-invoices.module.scss';

const WalletInvoices: React.FC = () => {
  const router = useRouter();
  const invoicesService = useMemo(() => new InvoicesService(), []);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const [dateFilterKey, setDateFilterKey] = useState(0);
  const {
    getQueriesForAPI,
    getRegularQuery,
    getFilterQuery,
    updateRegularQuery,
    updateFilterQuery,
    updateMultipleFilterQueries,
  } = useQueryHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'sortBy', defaultValue: 'paymentDate' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'search' },
    { key: 'walletId' },
    { key: 'walletName' },
    { key: 'startDateId' },
    { key: 'endDateId' },
  ] as const);

  const {
    data,
    isLoading,
    isValidating,
    mutate: refetchInvoices,
  } = useSWR({ key: 'getInvoices', filters }, payload => {
    const {
      pageNo,
      pageSize,
      search,
      sortBy,
      sortType,
      walletId,
      startDateId: paymentDateFrom,
      endDateId: paymentDateTo,
    } = payload.filters;
    const searchTrimmed = String(search ?? '').trim();
    const walletIdTrim = String(walletId ?? '').trim();
    return invoicesService.getInvoices(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        filters: {
          ...(searchTrimmed ? { search: searchTrimmed } : {}),
          ...(walletIdTrim ? { walletId: walletIdTrim } : {}),
          paymentDateFrom,
          paymentDateTo,
        },
        sort: getSortBy(columns, sortType as string, sortBy as string, 'paymentDate'),
      },
      { silent: true },
    );
  });

  const totalCount = data?.ccInvoices?.totalCount ?? 0;

  const handleDownload = async (row: CcInvoice) => {
    if (!row.downloadable) return;
    setDownloadingInvoice(row.invoiceNumber);
    const res = await invoicesService.downloadInvoice({ invoiceNumber: row.invoiceNumber }, { silent: true });
    if (res?.downloadWalletCCInvoicePdf) {
      await triggerDownloadByURL(res?.downloadWalletCCInvoicePdf, row.fileName || `invoice-${row.invoiceNumber}.pdf`);
    }
    setDownloadingInvoice(null);
    refetchInvoices();
  };
  const columns = useMemo(
    () => getWalletInvoicesColumns({ downloadInvoice: handleDownload, downloadingInvoice }),
    [handleDownload, downloadingInvoice],
  );

  const handlePaginationChange = (pageNo: number, pageSize: number, sort: any) => {
    updateRegularQuery(
      {
        pageNo,
        pageSize,
        sortBy: sort?.[0]?.id,
        sortType: sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'startDate', mode: 'single' },
      { key: 'endDate', mode: 'single' },
      { key: 'wallet', mode: 'single' },
      { key: 'search', mode: 'single' },
    ],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, [() => setDateFilterKey(prev => prev + 1)]);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            key="search-invoices"
            data-testid="search-invoices"
            placeholder="Search invoices (wallet or file name)"
            className={styles.search_input}
            initialValue={getRegularQuery('search')}
            onSearch={search => updateRegularQuery({ search })}
          />
          <WalletDropdown
            key={`invoice-wallet-${router.asPath}`}
            dropdownOptions={{
              mode: 'single',
              testId: 'invoice-wallet-filter',
              initialValue: getFilterQuery('wallet'),
              onChange: selected => updateFilterQuery('wallet', selected),
            }}
          />
        </div>

        <div className={styles.end_controls}>
          <DateRangeFilter
            key={`dateFilter-wallet-invoices${dateFilterKey}`}
            withoutUTCConversion
            onDateChange={value => {
              const startDate = value.startDate?.format(DATE_FORMAT.RFC3339);
              const endDate = value.endDate?.format(DATE_FORMAT.RFC3339);
              updateMultipleFilterQueries([
                {
                  key: 'startDate',
                  value: { label: 'startDate', value: startDate ?? '' },
                },
                {
                  key: 'endDate',
                  value: { label: 'endDate', value: endDate ?? '' },
                },
              ]);
            }}
          />
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={(data?.ccInvoices?.content as Array<CcInvoice>) ?? []}
        loading={isLoading || isValidating}
        enableColumnHiding={enableColumnHiding}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(totalCount),
          sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
        }}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default WalletInvoices;
