import { Advertiser, PlatformScope, StatusType, UserAdvanced } from 'types';
import { Badge, Button, carterColors, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import router from 'next/router';
import { convertToTitleCase, numericHelper, toTitleCase } from '@/common/helpers';
import MoreMenu from '@/components/menu/menu.component';
import ROUTES from '@/common/routes';
import { DATE_FORMAT } from '@/common/constants';
import useDateParser from '@/common/hooks/data-parser.hook';
import { ADVERTISER_TYPES } from '@/common/picker-options';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { LabelToolTip } from '@/components/tooltip';
import DateTime from '@/components/data-grid/date-time/date-time.component';

type TGetAdvertiserListColumns = {
  hasAdvertiserEditAccess?: boolean;
  handleAdvertiserDrawerOpen?: (row: Advertiser) => void;
  handleUpdateStatus?: (row: Advertiser) => void;
  hasOffsiteAccess?: boolean;
};

export const getAdvertiserListColumns = (config: TGetAdvertiserListColumns = {}) => {
  const { hasAdvertiserEditAccess, hasOffsiteAccess, handleAdvertiserDrawerOpen, handleUpdateStatus } = config;
  const columnHelper = createColumnHelper<Advertiser & { composition?: string; actions?: boolean }>();
  const columns: ColumnDef<Advertiser, any>[] = [];
  const { getParsedDate } = useDateParser();
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => (
        <LabelToolTip
          label={info.row.original.name ?? ''}
          url={hasAdvertiserEditAccess ? `${ROUTES.ADVERTISERS.BASE}/${info.row.original.id}` : undefined}
        />
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('id', {
      header: 'Advertiser ID',
      cell: info => <Badge label={info.getValue() ?? '--'} variant="info" />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('parentCompanyName', {
      header: 'Parent Company',
      cell: info => <Typography trimLength={20}>{info.getValue() ?? '--'}</Typography>,
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('parentCompanyId', {
      header: 'Parent Company ID',
      cell: info => <Badge label={info.getValue() ?? '--'} variant="info" />,
      size: 120,
      enableSorting: false,
    }),
  );

  if (hasOffsiteAccess) {
    columns.push(
      columnHelper.accessor('domains', {
        header: 'Domains',
        cell: info => <TableMoreItem options={(info.getValue() ?? []).map((label: string) => ({ label }))} />,
        size: 120,
        enableSorting: false,
      }),
    );
  }

  columns.push(
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => <StatusChip label={info.row.original.status || ''} />,
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('publisherSharePerc', {
      header: 'Revenue Sharing',
      cell: info => (
        <Typography>
          {numericHelper(info.row.original.publisherSharePerc || '', { append: '%', appendPosition: 'end' })}
        </Typography>
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('type', {
      header: 'Category',
      cell: info => (
        <TableMoreItem
          options={info
            .getValue()
            .split(', ')
            .map((item: string) => ({ label: convertToTitleCase(item) }))}
        />
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('composition', {
      header: 'Composition',
      cell: info => (
        <Button
          variant="text-only"
          size="small"
          style={{ color: carterColors['links-blue'] }}
          label="See All Users"
          onClick={() => handleAdvertiserDrawerOpen?.(info.row.original)}
        />
      ),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Date Added',
      cell: info => (
        <Typography>{getParsedDate(info.row.original.createdAt, DATE_FORMAT.MMM_DD_YYYY_HH_MM)}</Typography>
      ),
      size: 120,
      enableSorting: true,
    }),
  );

  if (hasAdvertiserEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        cell: ({ row }) => (
          <MoreMenu
            options={[
              {
                label: 'Edit Advertiser',
                onClick: () => {
                  router.push(`${ROUTES.ADVERTISERS.BASE}/${row.original.id}`);
                },
                'data-testid': 'advertiser-edit-option',
              },
              {
                label: row.original.status === StatusType.Active ? 'Disable Advertiser' : 'Enable Advertiser',
                apply: label => <span style={{ color: carterColors.red }}>{label}</span>,
                onClick: () => handleUpdateStatus?.(row.original),
                'data-testid':
                  row.original.status === StatusType.Active ? 'advertiser-disable-option' : 'advertiser-enable-option',
              },
            ]}
          />
        ),
      }),
    );
  }
  return columns;
};

export const userCompositionColumns = ({ platformScope }: { platformScope: PlatformScope & { both?: boolean } }) => {
  const columnHelper = createColumnHelper<UserAdvanced>();
  const columns: Array<ColumnDef<UserAdvanced, any>> = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      size: 120,
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue() || ''}</Typography>,
      enableSorting: false,
    }),
    columnHelper.accessor('email', {
      header: 'Email',
      size: 120,
      enableSorting: false,
    }),
  );
  if (platformScope.onsite) {
    columns.push(
      columnHelper.accessor('userType', {
        header: 'Role',
        size: 120,
        cell: ({ getValue }) => toTitleCase(getValue() || ''),
        enableSorting: false,
      }),
    );
  }
  columns.push(
    columnHelper.accessor('lastLoginTimestamp', {
      header: 'Last active',
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY} />,
      size: 140,
      enableSorting: false,
    }),
  );

  return columns;
};

export const getAdvertiserCategoryColumns = () => {
  const columnHelper = createColumnHelper<(typeof ADVERTISER_TYPES)[0]>();
  const columns: ColumnDef<(typeof ADVERTISER_TYPES)[0], any>[] = [];
  columns.push(
    columnHelper.accessor('label', {
      cell: info => info.getValue(),
    }),
  );
  return columns;
};
