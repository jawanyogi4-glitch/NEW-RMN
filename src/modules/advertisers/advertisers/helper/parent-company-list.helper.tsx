import { ParentCompany } from 'types';
import {
  Badge,
  Button,
  ColumnDef,
  createColumnHelper,
  HyperLink,
  MoreMenu,
  OverflowList,
  Typography,
} from 'carter-dsl';
import router from 'next/router';
import ROUTES from '@/common/routes';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import DateTimeParser from '@/lib/date-time-parser';
import { convertToTitleCase } from '@/common/helpers';
import { PencilIcon } from '@/lib/icons';

type TGetParentCompanyListColumns = {
  hasAdvertiserEditAccess?: boolean;
  handleAdvertiserDrawerOpen?: (row: ParentCompany) => void;
};

export const getParentCompanyListColumns = (config: TGetParentCompanyListColumns = {}) => {
  const { hasAdvertiserEditAccess, handleAdvertiserDrawerOpen } = config;
  const columnHelper = createColumnHelper<ParentCompany & { composition?: string; actions?: boolean }>();
  const columns: ColumnDef<ParentCompany, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info =>
        hasAdvertiserEditAccess ? (
          <HyperLink
            href={`${ROUTES.ADVERTISERS.ADD_PARENT_ADVERTISER}/${info.row.original.id}`}
            variant="body-medium"
            length={30}
          >
            {info.row.original.name ?? ''}
          </HyperLink>
        ) : (
          <Typography variant="body-medium" length={30}>
            {info.row.original.name ?? ''}
          </Typography>
        ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('id', {
      header: 'Parent Company ID',
      cell: info => <Badge size="medium">{info.getValue() ?? '--'}</Badge>,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('advertiserMappings', {
      header: 'Linked Advertiser',
      cell: info => (
        <OverflowList
          items={info.row.original.advertiserMappings ?? []}
          getLabel={item => item.name ?? ''}
          variant="body-medium"
          noWrap
        />
      ),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('composition', {
      header: 'See All',
      cell: info => (
        <Button variant="tertiary" size="small" onClick={() => handleAdvertiserDrawerOpen?.(info.row.original)}>
          See All Advertisers
        </Button>
      ),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Date Added',
      cell: info => <DateTime date={info.row.original.createdAt} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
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
            items={[
              {
                id: 'edit-parent-company',
                label: 'Edit Parent Company',
                icon: <PencilIcon />,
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
  const columns: ColumnDef<any, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      size: 120,
      cell: info => (
        <HyperLink href={`${ROUTES.ADVERTISERS.BASE}/${info.row.original.id}`} variant="body-medium" length={30}>
          {info.row.original.name || ''}
        </HyperLink>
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
      cell: info => info.getValue() ?? '--',
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('type', {
      header: 'Category',
      cell: info => (
        <OverflowList
          items={(info.getValue() ?? '')
            .split(', ')
            .filter(Boolean)
            .map((item: string) => convertToTitleCase(item))}
          getLabel={item => item}
          variant="body-medium"
          noWrap
        />
      ),
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Last active',
      cell: info => (
        <Typography variant="body-medium">
          {DateTimeParser(info.row.original.updatedAt).format(DATE_FORMAT.MMM_DD_YYYY)}
        </Typography>
      ),
      size: 140,
      enableSorting: false,
    }),
  );

  return columns;
};
