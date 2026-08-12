import React, { ChangeEventHandler, useCallback, useMemo } from 'react';
import {
  Button,
  DateRangePicker,
  SearchField,
  Table,
  TableFilter,
  Typography,
  type DateRangeValue,
  type TableFilterValue,
  type TablePaginationState,
} from 'carter-dsl';
import { ReportType, Wallet } from 'types';
import { DownloadIcon } from '@/lib/icons';
import { useQueryHelper } from '@/common/query-helper.hook';
import { DATE_FORMAT } from '@/common/constants';
import LedgerService from '@/services/ledger/ledger.service';
import { triggerDownloadByURL } from '@/common/helpers';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import {
  getWalletLedgerColumns,
  getWalletLedgerFilterGroups,
  getWalletLedgerFilterUpdates,
  getWalletLedgerFilterValue,
  useWalletLedgerList,
} from './helpers/wallet-ledger.helper';
import styles from './wallet-ledger.module.scss';

interface IWalletLedger {
  walletInfo: Wallet;
}

const WalletLedger = ({ walletInfo }: IWalletLedger) => {
  const { account, timeZone } = useAccount();
  const { table, isLoading } = useWalletLedgerList({ walletId: walletInfo?.id });
  const { getRegularQuery, getFilterQuery, updateRegularQuery, updateMultipleFilterQueries } = useQueryHelper();

  const startDateFilter = getFilterQuery('startDate');
  const endDateFilter = getFilterQuery('endDate');
  const startDateValue = startDateFilter && !Array.isArray(startDateFilter) ? startDateFilter.value : undefined;
  const endDateValue = endDateFilter && !Array.isArray(endDateFilter) ? endDateFilter.value : undefined;

  const dateRangeValue = useMemo<DateRangeValue>(() => {
    const start = startDateValue ? DateTimeParser(startDateValue).toDate() : null;
    const end = endDateValue ? DateTimeParser(endDateValue).toDate() : null;
    return { start, end };
  }, [startDateValue, endDateValue]);

  const minimumDate = useMemo(
    () => (account?.createdAt ? DateTimeParser(account.createdAt).toDate() : undefined),
    [account?.createdAt],
  );

  const columns = useMemo(() => getWalletLedgerColumns(), []);
  const filterGroups = useMemo(() => getWalletLedgerFilterGroups(), []);
  const filterValue = useMemo(() => getWalletLedgerFilterValue(getFilterQuery), [getFilterQuery]);

  const handleSearchChange = useCallback<ChangeEventHandler<HTMLInputElement>>(
    event => {
      const search = event.target.value.trim();
      if (search === (getRegularQuery('search') || '')) return;
      updateRegularQuery({ search });
    },
    [getRegularQuery, updateRegularQuery],
  );

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(getWalletLedgerFilterUpdates(value));
  };

  const handleDateRangeChange = ({ start, end }: DateRangeValue) => {
    const dateFmt = DATE_FORMAT.RFC3339;
    const startDate = start ? DateTimeParser(start).tz(timeZone).startOf('day').utc().format(dateFmt) : '';
    const endDate = end ? DateTimeParser(end).tz(timeZone).endOf('day').utc().format(dateFmt) : '';

    updateMultipleFilterQueries([
      {
        key: 'startDate',
        value: startDate ? { label: 'startDate', value: startDate } : [],
      },
      {
        key: 'endDate',
        value: endDate ? { label: 'endDate', value: endDate } : [],
      },
    ]);
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id ?? 'createdAt',
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const handleDownloadClick = async () => {
    const today = DateTimeParser.tz(timeZone);
    let reportPeriodStart: string;
    let reportPeriodEnd: string;

    if (walletInfo.startDate && walletInfo.endDate) {
      const startDate = DateTimeParser.tz(walletInfo.startDate, timeZone).startOf('day');
      const endDate = DateTimeParser.tz(walletInfo.endDate, timeZone).endOf('day');
      reportPeriodStart = `${startDate.format('YYYY-MM-DD')}T00:00:00`;
      reportPeriodEnd = today.isBefore(endDate)
        ? today.format('YYYY-MM-DDTHH:mm:ss')
        : `${endDate.format('YYYY-MM-DD')}T23:59:59`;
    } else {
      const createdAt = account?.createdAt ?? walletInfo.createdAt;
      const startDate = DateTimeParser.tz(createdAt, timeZone).startOf('day');
      reportPeriodStart = `${startDate.format('YYYY-MM-DD')}T00:00:00`;
      reportPeriodEnd = today.format('YYYY-MM-DDTHH:mm:ss');
    }

    const ledgerService = new LedgerService();
    const response = await ledgerService.createLedgerExportReport({
      report: {
        name: `${walletInfo.name} - Ledger Report`,
        type: ReportType.ExportWalletLedger,
        coverAllWallet: false,
        coverageWalletIds: [walletInfo.id],
        reportPeriodStart,
        reportPeriodEnd,
      },
    });
    if (response?.createLedgerExportReport?.url) {
      await triggerDownloadByURL(response.createLedgerExportReport.url);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          placeholder="Search"
          defaultValue={getRegularQuery('search')}
          debounceMs={1000}
          onChange={handleSearchChange}
        />
        <div className={styles.actions}>
          <DateRangePicker
            value={dateRangeValue}
            timezone={timeZone}
            valueOutput="timezone"
            minimumDate={minimumDate}
            maximumDate={DateTimeParser.tz(timeZone).toDate()}
            inceptionDate={minimumDate}
            onDateChange={handleDateRangeChange}
          />
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={handleFilterChange}
            triggerAriaLabel="Ledger filters"
          />
          <Button variant="secondary" size="small" startIcon={<DownloadIcon />} onClick={handleDownloadClick}>
            Export
          </Button>
        </div>
      </div>
      <Table
        columns={columns}
        tableTitle={({ totalCount }) => <Typography>{`Ledger Entries Found: ${totalCount}`}</Typography>}
        fixedColumns={{ left: 1 }}
        loading={isLoading}
        data={table.list || []}
        pagination={table.pagination}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default WalletLedger;
