import {
  carterColors,
  Chip,
  DateRangePicker,
  SearchField,
  TableFilter,
  Typography,
  type DateRangeValue,
  type TableFilterValue,
} from 'carter-dsl';
import { ChangeEventHandler, useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import { DataTable } from 'shyftlabs-dsl';
import { CcInvoice, CcInvoicesQueryVariables, WalletKind, WalletPaymentMethod } from 'types';
import { getSortBy } from '@/common/data-table.helper';
import { triggerDownloadByURL } from '@/common/helpers';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser from '@/lib/date-time-parser';
import InvoicesService from '@/services/wallet/invoices.services';
import useInvoiceWalletFilter, { WALLET_FILTER_ID } from '../../hooks/use-invoice-wallet-filter.hook';
import { getCCInvoicesColumns, getInvoicePaymentDateFilters } from '../../helpers/invoices.helper';
import styles from './cc-invoices.module.scss';

type CcInvoicesFiltersState = CcInvoicesQueryVariables & {
  sortBy?: string;
  sortType?: string;
};

const CCInvoices = () => {
  const { timeZone, account } = useAccount();
  const invoicesService = useMemo(() => new InvoicesService(), []);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRangeValue>({ start: null, end: null });

  const [invoicesFilters, setInvoicesFilters] = useState<CcInvoicesFiltersState>({
    page: 1,
    pageSize: 10,
    sortBy: 'paymentDate',
    sortType: '-',
    filters: {
      kind: WalletKind.Offsite,
    },
  });

  const selectedWalletId = invoicesFilters.filters?.walletId ?? undefined;
  const minimumStartDate = account?.createdAt ? DateTimeParser(account.createdAt) : DateTimeParser.tz(timeZone);

  const { walletFilterItem } = useInvoiceWalletFilter({
    cacheKey: 'cc-invoices-wallets-list',
    kinds: [WalletKind.Offsite],
    paymentMethods: [WalletPaymentMethod.CreditCard],
  });

  const {
    isLoading,
    isValidating,
    data,
    mutate: refetchInvoices,
  } = useSWR({ key: 'cc-invoices', filters: invoicesFilters }, payload => {
    const { page, pageSize, sortBy, sortType, filters } = payload.filters;
    const searchTrimmed = String(filters?.search ?? '').trim();
    const walletIdTrim = String(filters?.walletId ?? '').trim();
    return invoicesService.getInvoices(
      {
        page: Number(page),
        pageSize: Number(pageSize),
        filters: {
          paymentMethod: WalletPaymentMethod.CreditCard,
          kind: WalletKind.Offsite,
          ...(searchTrimmed ? { search: searchTrimmed } : {}),
          ...(walletIdTrim ? { walletId: walletIdTrim } : {}),
          ...(filters?.paymentDateFrom ? { paymentDateFrom: filters.paymentDateFrom } : {}),
          ...(filters?.paymentDateTo ? { paymentDateTo: filters.paymentDateTo } : {}),
        },
        sort: getSortBy(columns, sortType as string, sortBy as string, 'paymentDate'),
      },
      { silent: true },
    );
  });

  const handleDownload = async (row: CcInvoice) => {
    if (!row.downloadable) return;
    setDownloadingInvoice(row.invoiceNumber);
    const res = await invoicesService.downloadInvoice(
      { invoiceNumber: row.invoiceNumber, kind: WalletKind.Offsite },
      { silent: true },
    );
    if (res?.downloadWalletCCInvoicePdf) {
      await triggerDownloadByURL(res?.downloadWalletCCInvoicePdf, row.fileName || `invoice-${row.invoiceNumber}.pdf`);
    }
    setDownloadingInvoice(null);
    refetchInvoices();
  };

  const columns = useMemo(
    () =>
      getCCInvoicesColumns({
        downloadInvoice: handleDownload,
        downloadingInvoice,
        isOffsite: true,
      }),
    [downloadingInvoice],
  );

  const handleSearchChange = useCallback<ChangeEventHandler<HTMLInputElement>>(event => {
    const search = event.target.value.trim();
    setInvoicesFilters(prev => {
      const nextSearch = search || undefined;
      if (prev.filters?.search === nextSearch) return prev;
      return {
        ...prev,
        page: 1,
        filters: {
          ...prev.filters,
          search: nextSearch,
        },
      };
    });
  }, []);

  const handleDateChange = useCallback(
    ({ start, end }: DateRangeValue) => {
      setDateRange({ start, end });
      const paymentDates = getInvoicePaymentDateFilters(start, end, timeZone);
      setInvoicesFilters(prev => ({
        ...prev,
        page: 1,
        filters: {
          ...prev.filters,
          paymentDateFrom: paymentDates.paymentDateFrom,
          paymentDateTo: paymentDates.paymentDateTo,
        },
      }));
    },
    [timeZone],
  );

  const handleFilterChange = (value: TableFilterValue) => {
    setInvoicesFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        walletId: value[WALLET_FILTER_ID]?.[0] || undefined,
      },
    }));
  };

  const handlePaginationChange = (pageNo: number, pageSize: number, sort: Array<{ id: string; desc: boolean }>) => {
    setInvoicesFilters(prev => ({
      ...prev,
      page: pageNo,
      pageSize,
      sortBy: sort?.[0]?.id ?? prev.sortBy,
      sortType: sort?.[0]?.desc ? '-' : '+',
    }));
  };

  const filterGroups = useMemo(
    () => [
      {
        id: 'invoice-filters',
        filters: [walletFilterItem],
      },
    ],
    [walletFilterItem],
  );

  const filterValue = useMemo(() => {
    const value: TableFilterValue = {};
    if (selectedWalletId) {
      value[WALLET_FILTER_ID] = [String(selectedWalletId)];
    }
    return value;
  }, [selectedWalletId]);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.header_title_container}>
          <Typography variant="heading-medium" color={carterColors['brand-800']}>
            Credit Card Invoices
          </Typography>
          <Chip label="Auto-charged" intent="positive" />
        </div>
        <Typography variant="label-default" color={carterColors['neutral-500']}>
          Charged automatically to the card on generation. One invoice per wallet per Monthly cycle.
        </Typography>
      </div>

      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          placeholder="Search invoices (wallet or file name)"
          onChange={handleSearchChange}
          data-testid="search-invoices"
        />
        <div className={styles.filters_actions}>
          <DateRangePicker
            value={dateRange}
            timezone={timeZone}
            valueOutput="timezone"
            minimumDate={minimumStartDate.toDate()}
            maximumDate={DateTimeParser.tz(timeZone).toDate()}
            inceptionDate={minimumStartDate.toDate()}
            onDateChange={handleDateChange}
          />
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={handleFilterChange}
            triggerAriaLabel="Invoice filters"
            data-testid="invoice-wallet-filter"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={(data?.ccInvoices?.content as Array<CcInvoice>) ?? []}
        loading={isLoading || isValidating}
        enableColumnHiding={false}
        pagination={{
          pageNo: Number(invoicesFilters.page),
          pageSize: Number(invoicesFilters.pageSize),
          totalCount: Number(data?.ccInvoices?.totalCount),
          sort: [{ id: invoicesFilters.sortBy as string, desc: invoicesFilters.sortType === '-' }],
        }}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default CCInvoices;
