import { ColumnDef, createColumnHelper } from 'shyftlabs-dsl';
import { WalletHistory, WalletHistoryType } from 'types';
import { DownloadIcon } from '@/lib/icons';
import Hyperlink from '@/components/hyperlink/hyperlink.component';
import ROUTES from '@/common/routes';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import NegativePositiveHandler from '@/components/positiveNegativeStatus/positiveNegativeStatus.component';
import { toTitleCase } from '@/common/helpers';
import useDateParser from '@/common/hooks/data-parser.hook';
import { RoundingTooltip } from '@/components/tooltip';
import styles from './../../wallet-details/components/Tabs/wallet-tabs.module.scss';

interface ITransactionColumns {
  onDownloadFile?: (fileUrl: string) => void;
  dateFormat: string;
}

const getActivityDetails = (row: WalletHistory) => {
  switch (row.activityType) {
    case WalletHistoryType.AdItemRefund:
    case WalletHistoryType.AllocatedToAdItem:
    case WalletHistoryType.RefundedFromAdItem:
      return {
        urlLabel: row.metadata?.adItemName ?? row.metadata?.campaignName ?? '',
        url: `${ROUTES.AD_ITEM.BASE}/${row.metadata?.adItemId}`,
      };
    case WalletHistoryType.WalletFundsTransferred:
      return {
        titleAppend: 'to',
        urlLabel: row.metadata?.transferredToWalletName,
        url: `${ROUTES.WALLET.BASE}/${row.metadata?.transferredToWalletId}`,
      };
    case WalletHistoryType.WalletFundsAllocated:
      return {
        titleAppend: 'from',
        urlLabel: row.metadata?.transferredFromWalletName,
        url: `${ROUTES.WALLET.BASE}/${row.metadata?.transferredFromWalletId}`,
      };
    default:
      return {};
  }
};

export const transactionColumns = (config: ITransactionColumns) => {
  const { onDownloadFile, dateFormat } = config;
  const { getParsedDate } = useDateParser();
  const columnHelper = createColumnHelper<WalletHistory>();
  const columns: ColumnDef<WalletHistory, any>[] = [];

  columns.push(
    columnHelper.accessor('createdAt', {
      header: 'Date Time Stamp',
      cell: info => <p>{getParsedDate(info.getValue(), dateFormat)}</p>,
      size: 160,
    }),
    columnHelper.accessor('id', {
      header: 'Transaction ID',
      cell: info => {
        const row = info.row.original;
        if (
          row.activityType === WalletHistoryType.WalletFundsAllocated ||
          row.activityType === WalletHistoryType.WalletFundsAllocatedWithLegalContractActive ||
          row.activityType === WalletHistoryType.WalletAddFundsWithCreditCardSuccess
        ) {
          return info.getValue();
        }
        return '--';
      },
      size: 140,
    }),
    columnHelper.accessor('userName', {
      header: 'User',
      cell: info => info.getValue(),
      size: 120,
    }),
    columnHelper.accessor('activityType', {
      header: 'Activity Type',
      cell: info => {
        const row = info.row.original;
        if (row.metadata) {
          const rowInfo = getActivityDetails(row);
          if (rowInfo.url) {
            return (
              <p>
                {toTitleCase(`${row.activityType} `)}
                {rowInfo.titleAppend ? `${rowInfo.titleAppend} ` : ''}
                <Hyperlink label={rowInfo.urlLabel} url={rowInfo.url} />
              </p>
            );
          }
        }
        return (
          <p className={styles.activity_type}>
            {toTitleCase(row.activityType)}
            {row.fileUrl && <DownloadIcon onClick={() => onDownloadFile?.(row.fileUrl!)} />}
          </p>
        );
      },
      size: 200,
    }),
    columnHelper.accessor('ioContractNumber', {
      header: 'Contract Number',
      cell: info => info.getValue() ?? '--',
      size: 140,
    }),
    columnHelper.accessor('amount', {
      header: () => <RoundingTooltip>Activity</RoundingTooltip>,
      cell: info => {
        const row = info.row.original;
        return (
          <NegativePositiveHandler
            activityType={row.activityType as WalletHistoryType}
            value={row?.amount?.toString() as string}
            variant={row.creditStatus ? row.creditStatus : 'credit_failed'}
          />
        );
      },
      size: 120,
    }),
    columnHelper.accessor('currentBalance', {
      header: 'Available Balance',
      cell: info => <NumericHelper value={info.getValue()} showTooltip fallback="--" />,
      size: 140,
    }),
  );

  return columns;
};
