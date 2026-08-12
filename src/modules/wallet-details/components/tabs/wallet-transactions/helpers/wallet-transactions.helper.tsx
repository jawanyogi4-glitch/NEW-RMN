import {
  Button,
  ColumnDef,
  HyperLink,
  NumericDisplay,
  Typography,
  createColumnHelper,
  type TableFilterGroup,
  type TableFilterItem,
  type TableFilterValue,
} from 'carter-dsl';
import { WalletHistory, WalletHistoryType } from 'types';
import { DATE_FORMAT, WalletHistoryTypeOptions } from '@/common/constants';
import { toTitleCase } from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import NegativePositiveHandler from '@/components/positiveNegativeStatus/positiveNegativeStatus.component';
import RoundingHeader from '@/modules/wallets/wallet/components/rounding-header/rounding-header.component';
import { DownloadIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import { SelectOption } from '@/types/common';
import styles from '../wallet-transactions.module.scss';

export const USER_FILTER_ID = 'user';
export const ACTIVITY_TYPE_FILTER_ID = 'activityType';

type FilterQueryValue = SelectOption<string> | SelectOption<string>[] | undefined;

type UserOption = {
  label: string;
  value: string;
};

type GetWalletTransactionColumnsArgs = {
  onDownloadFile?: (fileUrl: string) => void;
};

type GetWalletTransactionFilterGroupsArgs = {
  showActivityTypeFilter?: boolean;
  userFilterItem: TableFilterItem;
};

type GetWalletTransactionFilterUpdatesArgs = {
  value: TableFilterValue;
  showActivityTypeFilter?: boolean;
  usersList: UserOption[];
  currentUser?: SelectOption<string>;
};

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
    case WalletHistoryType.RefundedFromUnifiedCampaign:
      return {
        titleAppend: 'from',
        urlLabel: row.metadata?.campaignName,
        url: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${row.metadata?.campaignId}`,
      };
    case WalletHistoryType.AllocatedToUnifiedCampaign:
      return {
        titleAppend: 'to',
        urlLabel: row.metadata?.campaignName,
        url: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${row.metadata?.campaignId}`,
      };
    default:
      return {};
  }
};

export const getWalletTransactionColumns = ({ onDownloadFile }: GetWalletTransactionColumnsArgs = {}) => {
  const columnHelper = createColumnHelper<WalletHistory>();
  const columns: ColumnDef<WalletHistory, any>[] = [
    columnHelper.accessor('createdAt', {
      header: 'Date Time Stamp',
      cell: info =>
        info.getValue() ? (
          <DateTime date={info.getValue()} dateFormat={DATE_FORMAT.MM_D_YYYY_H_MM_A} />
        ) : (
          <Typography variant="body-medium">--</Typography>
        ),
      enableSorting: true,
    }),
    columnHelper.accessor('id', {
      header: 'Transaction ID',
      cell: info => {
        const row = info.row.original;
        const showId =
          row.activityType === WalletHistoryType.WalletFundsAllocated ||
          row.activityType === WalletHistoryType.WalletFundsAllocatedWithLegalContractActive ||
          row.activityType === WalletHistoryType.WalletAddFundsWithCreditCardSuccess;

        return <Typography variant="body-medium">{showId ? info.getValue() : '--'}</Typography>;
      },
      enableSorting: true,
    }),
    columnHelper.accessor('userName', {
      header: 'User',
      cell: info => (
        <Typography length={30} variant="body-medium">
          {info.getValue() ?? '--'}
        </Typography>
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('activityType', {
      header: 'Activity Type',
      cell: info => {
        const row = info.row.original;
        if (row.metadata) {
          const rowInfo = getActivityDetails(row);
          if (rowInfo.url) {
            return (
              <div className={styles.activity_type}>
                <Typography variant="body-medium">
                  {toTitleCase(`${row.activityType} `)}
                  {rowInfo.titleAppend ? `${rowInfo.titleAppend} ` : ''}
                </Typography>
                <HyperLink href={rowInfo.url} variant="body-medium" length={30}>
                  {rowInfo.urlLabel}
                </HyperLink>
              </div>
            );
          }
        }

        return (
          <div className={styles.activity_type}>
            <Typography variant="body-medium">{toTitleCase(row.activityType)}</Typography>
            {row.fileUrl && (
              <Button
                variant="tertiary"
                size="small"
                startIcon={<DownloadIcon />}
                onClick={() => onDownloadFile?.(row.fileUrl!)}
                aria-label="Download file"
              />
            )}
          </div>
        );
      },
      enableSorting: true,
    }),
    columnHelper.accessor('ioContractNumber', {
      header: 'Contract Number',
      cell: info => <Typography variant="body-medium">{info.getValue() ?? '--'}</Typography>,
      enableSorting: false,
    }),
    columnHelper.accessor('amount', {
      header: () => <RoundingHeader>Activity</RoundingHeader>,
      meta: { label: 'Activity' },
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
      enableSorting: true,
    }),
    columnHelper.accessor('currentBalance', {
      header: 'Available Balance',
      cell: info => (
        <NumericDisplay value={info.getValue()} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
      enableSorting: true,
    }),
  ];

  return columns;
};

export const getWalletTransactionFilterGroups = ({
  showActivityTypeFilter,
  userFilterItem,
}: GetWalletTransactionFilterGroupsArgs): TableFilterGroup[] => {
  const filters: TableFilterItem[] = [userFilterItem];

  if (showActivityTypeFilter) {
    filters.push({
      id: ACTIVITY_TYPE_FILTER_ID,
      label: 'Activity Type',
      selectionMode: 'multiple',
      list: {
        options: WalletHistoryTypeOptions.map(option => ({
          label: option.label,
          value: option.value,
        })),
        search: { enabled: true, placeholder: 'Search activity types' },
      },
    });
  }

  return [
    {
      id: 'transaction-filters',
      filters,
    },
  ];
};

export const getWalletTransactionFilterValue = ({
  getFilterQuery,
  showActivityTypeFilter,
}: {
  getFilterQuery: (key: string, mode?: 'single' | 'multiple') => FilterQueryValue;
  showActivityTypeFilter?: boolean;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  const user = getFilterQuery(USER_FILTER_ID);
  const userValue = !Array.isArray(user) ? user?.value : undefined;
  if (userValue && userValue !== 'all') {
    value[USER_FILTER_ID] = [userValue];
  }

  if (showActivityTypeFilter) {
    const activityType = getFilterQuery(ACTIVITY_TYPE_FILTER_ID, 'multiple');
    if (Array.isArray(activityType) && activityType.length > 0) {
      value[ACTIVITY_TYPE_FILTER_ID] = activityType.map(option => option.value);
    }
  }

  return value;
};

type FilterUpdate = {
  key: string;
  value: { label: string; value: string } | Array<{ label: string; value: string }>;
};

export const getWalletTransactionFilterUpdates = ({
  value,
  showActivityTypeFilter,
  usersList,
  currentUser,
}: GetWalletTransactionFilterUpdatesArgs): FilterUpdate[] => {
  const selectedUser = value[USER_FILTER_ID]?.[0];
  const userOption =
    usersList.find(option => option.value === selectedUser) ??
    (currentUser?.value === selectedUser
      ? { label: currentUser.label ?? '', value: String(currentUser.value) }
      : undefined);

  const updates: FilterUpdate[] = [
    {
      key: USER_FILTER_ID,
      value: userOption ? { label: userOption.label, value: userOption.value } : [],
    },
  ];

  if (showActivityTypeFilter) {
    const selectedActivityTypes = value[ACTIVITY_TYPE_FILTER_ID] ?? [];
    const activityOptions = selectedActivityTypes
      .map(selectedValue => WalletHistoryTypeOptions.find(option => option.value === selectedValue))
      .filter((option): option is (typeof WalletHistoryTypeOptions)[number] => Boolean(option))
      .map(option => ({ label: option.label, value: option.value }));

    updates.push({
      key: ACTIVITY_TYPE_FILTER_ID,
      value: activityOptions,
    });
  }

  return updates;
};
