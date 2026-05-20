import { Button, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import { ReportType, Wallet } from 'types';
import { DownloadIcon } from '@/lib/icons';
import {
  getWalletLedgerColumns,
  useWalletLedgerList,
  useWalletLedgerFilterManager,
} from '@/modules/wallet-details/helper/wallet-ledger.helper';
import { LEDGER_DIRECTION_OPTIONS, LEDGER_EVENT_TYPE_OPTIONS } from '@/common/picker-options';
import { useQueryHelper } from '@/common/query-helper.hook';
import { DATE_FORMAT } from '@/common/constants';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import DateRangeFilter from '@/components/date-range-filter/DateRangeFilter.component';
import LedgerService from '@/services/ledger/ledger.service';
import { triggerDownloadByURL } from '@/common/helpers';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import styles from './wallet-ledger.module.scss';

interface IWalletLedger {
  walletInfo: Wallet;
}

const WalletLedger = ({ walletInfo }: IWalletLedger) => {
  const { account, timeZone } = useAccount();
  const { table, isLoading } = useWalletLedgerList({ walletId: walletInfo?.id });
  const { clearAllFilters, filterManager } = useWalletLedgerFilterManager();
  const { getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery, updateMultipleFilterQueries } =
    useQueryHelper();

  const startDateFilter = getFilterQuery('startDate');
  const endDateFilter = getFilterQuery('endDate');
  const startDateValue = startDateFilter && !Array.isArray(startDateFilter) ? startDateFilter.value : undefined;
  const endDateValue = endDateFilter && !Array.isArray(endDateFilter) ? endDateFilter.value : undefined;
  const dateRangeInitialValue = useMemo(
    () => (startDateValue || endDateValue ? { startDate: startDateValue, endDate: endDateValue } : null),
    [startDateValue, endDateValue],
  );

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
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            placeholder="Search"
            initialValue={getRegularQuery('search')}
            onSearch={search => updateRegularQuery({ search })}
          />
          <PriorityFilters
            placeholder="Type"
            mode="single"
            options={LEDGER_DIRECTION_OPTIONS}
            initialValue={getFilterQuery('direction')}
            onChange={selected => {
              updateFilterQuery('direction', selected);
            }}
          />
          <PriorityFilters
            placeholder="Method"
            mode="single"
            options={LEDGER_EVENT_TYPE_OPTIONS}
            initialValue={getFilterQuery('eventType')}
            onChange={selected => {
              updateFilterQuery('eventType', selected);
            }}
          />
        </div>
        <div className={styles.actions_container}>
          <DateRangeFilter
            initialValue={dateRangeInitialValue}
            onDateChange={value => {
              const dateFmt = DATE_FORMAT.RFC3339;
              const startDate = value.startDate?.format(dateFmt);
              const endDate = value.endDate?.format(dateFmt);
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
          <Button
            size="small"
            variant="secondary"
            iconPosition="left"
            label="Export"
            icon={<DownloadIcon />}
            onClick={handleDownloadClick}
          />
          <ClearAllFilter
            isVisible={filterManager.hasAnySelections()}
            onClearAll={clearAllFilters}
            className="custom-clear-all"
          />
        </div>
      </div>
      <DataTable
        columns={getWalletLedgerColumns()}
        loading={isLoading}
        data={table.list || []}
        pagination={table.pagination}
        enableColumnHiding={false}
        onPaginationChange={(pageNo, pageSize, sort) => {
          updateRegularQuery(
            { pageNo, pageSize, sortBy: sort?.[0]?.id, sortType: sort?.[0]?.desc ? '-' : '+' },
            { resetPage: false },
          );
        }}
      />
    </div>
  );
};

export default WalletLedger;
