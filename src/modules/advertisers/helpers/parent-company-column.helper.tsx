import { ParentCompany } from 'types';
import { Badge, Button, ColumnDef, Typography, carterColors, createColumnHelper } from 'shyftlabs-dsl';
import router from 'next/router';
import MoreMenu from '@/components/menu/menu.component';
import ROUTES from '@/common/routes';
import { DATE_FORMAT } from '@/common/constants';
import useDateParser from '@/common/hooks/data-parser.hook';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import DateTimeParser from '@/lib/date-time-parser';
import { convertToTitleCase } from '@/common/helpers';
import { LabelToolTip } from '@/components/tooltip';

type TGetParentCompanyListColumns = {
  hasAdvertiserEditAccess?: boolean;
  handleAdvertiserDrawerOpen?: (row: ParentCompany) => void;
  handleUpdateStatus?: (row: ParentCompany) => void;
};

export const getParentCompanyListColumns = (config: TGetParentCompanyListColumns = {}) => {
  const { hasAdvertiserEditAccess, handleAdvertiserDrawerOpen } = config;
  const columnHelper = createColumnHelper<ParentCompany & { composition?: string; actions?: boolean }>();
  const columns: ColumnDef<ParentCompany, any>[] = [];
  const { getParsedDate } = useDateParser();
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => (
        <LabelToolTip
          label={info.row.original.name ?? ''}
          url={
            hasAdvertiserEditAccess ? `${ROUTES.ADVERTISERS.ADD_PARENT_ADVERTISER}/${info.row.original.id}` : undefined
          }
        />
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('id', {
      header: 'Parent Company ID',
      cell: info => <Badge label={info.getValue() ?? '--'} variant="info" />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('advertiserMappings', {
      header: 'Linked Advertiser',
      cell: info => {
        return (
          <TableMoreItem
            options={
              info.row.original.advertiserMappings?.map(item => {
                return {
                  label: item.name,
                };
              }) ?? []
            }
          />
        );
      },
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('composition', {
      header: 'See All',
      cell: info => (
        <Button
          variant="text-only"
          size="small"
          style={{ color: carterColors['links-blue'] }}
          label="See All Advertisers"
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
                label: 'Edit Parent Company',
                onClick: () => {
                  router.push(`${ROUTES.ADVERTISERS.ADD_PARENT_ADVERTISER}/${row.original.id}`);
                },
              },
            ]}
          />
        ),
      }),
    );
  }
  return columns;
};

export const advertiserCompositionColumns = () => {
  const columnHelper = createColumnHelper<any>();
  const columns: any = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      size: 120,
      cell: info => (
        <LabelToolTip label={info.row.original.name || ''} url={`${ROUTES.ADVERTISERS.BASE}/${info.row.original.id}`} />
      ),
      enableSorting: false,
    }),
    columnHelper.accessor('id', {
      header: 'Advertiser ID',
      cell: info => info.getValue(),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('publisherSharePerc', {
      header: 'Revenue Sharing',
      cell: info => info.getValue(),
      size: 120,
      enableSorting: false,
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
      enableSorting: false,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Last active',
      cell: info => (
        <Typography>{DateTimeParser(info.row.original.updatedAt).format(DATE_FORMAT.MMM_DD_YYYY)}</Typography>
      ),
      size: 140,
      enableSorting: false,
    }),
  );

  return columns;
};
