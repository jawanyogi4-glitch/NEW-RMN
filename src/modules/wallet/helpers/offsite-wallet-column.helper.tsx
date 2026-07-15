import { carterColors, Chip, ColumnDef, createColumnHelper, Typography } from 'shyftlabs-dsl';
import { Wallet, WalletType } from 'types';
import { toTitleCase } from '@/common/helpers';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { LabelToolTip, RoundingTooltip } from '@/components/tooltip';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import MoreMenu from '@/components/menu/menu.component';
import { Tooltip } from '@/lib/material-ui';
import ROUTES from '@/common/routes';
import styles from '../styles/offsite-wallet-list.module.scss';

const CHANNEL_LOGO_PREVIEW_MAX = 3;

const ChannelLogoList: React.FC<{ logoUrls?: string[] | null }> = ({ logoUrls }) => {
  if (!logoUrls?.length) {
    return <>--</>;
  }

  const visible = logoUrls.slice(0, CHANNEL_LOGO_PREVIEW_MAX);
  const rest = logoUrls.slice(CHANNEL_LOGO_PREVIEW_MAX);

  return (
    <div className={styles.channel_logo_container}>
      {visible.map(item => (
        <img src={item} alt="DSP Logo" key={item} />
      ))}
      {rest.length > 0 && (
        <Tooltip
          classes={{ tooltip: styles.channel_logo_tooltip }}
          title={
            <div className={styles.channel_logo_tooltip_panel}>
              {rest.map((item, index) => (
                <img src={item} alt="DSP Logo" key={`${item}-${index}`} />
              ))}
            </div>
          }
        >
          <div className={styles.channel_logo_more}>{`+ ${rest.length}`}</div>
        </Tooltip>
      )}
    </div>
  );
};

type TGetOffsiteWalletColumns = {
  isPublisher?: boolean;
  hasEditPermission?: boolean;
  onEditWalletClick?: (row: Wallet) => void;
  onManageFundClick?: (row: Wallet) => void;
  onSuspendClick?: (row: Wallet) => void;
};

export const getOffsiteWalletColumns = (config: TGetOffsiteWalletColumns = {}) => {
  const { isPublisher, hasEditPermission, onEditWalletClick, onManageFundClick, onSuspendClick } = config;
  const columnHelper = createColumnHelper<Wallet>();
  const columns: ColumnDef<Wallet, any>[] = [];
  columns.push(
    columnHelper.accessor('id', {
      header: 'Wallet ID',
      cell: info => <Chip label={info.getValue()} disabled />,
      enableSorting: true,
    }),
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => (
        <LabelToolTip
          trimLength={30}
          url={`${ROUTES.WALLET.BASE}/${info.row.original.id}`}
          label={info.row.original.name}
        />
      ),
    }),
    columnHelper.accessor('dspLogoUrls', {
      header: 'Channel',
      enableSorting: false,
      cell: info => <ChannelLogoList logoUrls={info.getValue()} />,
    }),
  );

  if (isPublisher) {
    columns.push(
      columnHelper.accessor('type', {
        header: 'Wallet type',
        cell: info => toTitleCase(info.row.original?.type),
        size: 180,
        enableSorting: true,
      }),
    );
  }

  columns.push(
    columnHelper.accessor('parentCompany', {
      header: 'Parent Company',
      enableSorting: false,
      cell: ({ getValue }) => <Typography>{getValue()?.name || '--'}</Typography>,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertisers',
      enableSorting: false,
      cell: info => {
        const walletType = info.row.original.type;
        if (walletType === WalletType.AdvertiserSpecific) {
          return <p>{info.row.original.advertiserName ?? ''}</p>;
        }
        if (walletType === WalletType.ParentLevel) {
          return <TableMoreItem options={info.row?.original.parentLevelAdvertisersMapping || []} dataKey="name" />;
        }
        return <p> All </p>;
      },
      size: 100,
    }),
    columnHelper.accessor('userGroupIdList', {
      header: 'Teams',
      enableSorting: false,
      cell: info => {
        return info.row?.original.allowAllUserGroups ? (
          <p>All</p>
        ) : (
          <TableMoreItem options={info.row.original?.userGroupMapping ?? []} dataKey="name" />
        );
      },
      size: 140,
    }),
    columnHelper.accessor('totalAmount', {
      header: () => <RoundingTooltip>Total Added</RoundingTooltip>,
      cell: info => (
        <NumericHelper
          value={info.row.original.totalAmount}
          fallback="--"
          config={{
            trimTo: 2,
          }}
          showTooltip
        />
      ),
      enableSorting: true,
      size: 140,
    }),
    columnHelper.accessor('currentBalance', {
      header: () => <RoundingTooltip>Available Balance</RoundingTooltip>,
      cell: info => (
        <NumericHelper
          value={info.row.original.currentBalance}
          fallback="--"
          config={{
            trimTo: 2,
          }}
          showTooltip
        />
      ),
      size: 140,
      enableSorting: true,
    }),
    columnHelper.accessor('billedToDate', {
      header: () => <RoundingTooltip>Billed To Date</RoundingTooltip>,
      cell: info => (
        <NumericHelper
          value={info.row.original.billedToDate}
          fallback="--"
          config={{
            trimTo: 2,
          }}
          showTooltip
        />
      ),
      size: 140,
      enableSorting: false,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created On',
      cell: info => <DateTime date={info.row.original.createdAt} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />,
      size: 140,
      enableSorting: true,
    }),
  );

  if (hasEditPermission) {
    columns.push(
      columnHelper.display({
        id: 'options',
        header: 'Options',
        enableSorting: false,

        cell: ({ row }) => (
          <MoreMenu
            options={[
              {
                label: 'Edit Wallet',
                apply: (label: string) => <Typography color={carterColors['links-blue']}>{label}</Typography>,
                onClick: () => onEditWalletClick?.(row.original),
              },
              {
                label: 'Manage Fund',
                apply: (label: string) => <Typography>{label}</Typography>,
                onClick: () => onManageFundClick?.(row.original),
              },
              {
                label: 'Suspend Wallet',
                apply: (label: string) => <Typography color={carterColors['red-500']}>{label}</Typography>,
                onClick: () => onSuspendClick?.(row.original),
              },
            ]}
          />
        ),
      }),
    );
  }

  return columns;
};
