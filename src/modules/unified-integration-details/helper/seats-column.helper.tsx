import {
  Chip,
  ColumnDef,
  createColumnHelper,
  MoreMenu,
  OverflowList,
  Typography,
  type MoreMenuItem,
} from 'carter-dsl';
import { DspAccount, StatusType } from 'types';
import { getStatusChipIntent } from '@/common/status-chip.helper';

type TGetSeatsColumn = {
  hasEditAccess?: boolean;
  handleEdit: (row: DspAccount) => void;
  handleDisable: (row: DspAccount) => void;
};

const isInternalSeatRow = (row: DspAccount) => /\binternal\b/i.test(String(row.seatDescription ?? '').trim());

export const getSeatsColumn = ({ hasEditAccess, handleEdit, handleDisable }: TGetSeatsColumn) => {
  const columnHelper = createColumnHelper<DspAccount>();
  const columns: ColumnDef<DspAccount, any>[] = [];

  columns.push(
    columnHelper.accessor('orgName', {
      header: 'Org. Name',
      enableSorting: true,
      cell: info => (
        <Typography length={30} variant="body-medium">
          {info?.row?.original.orgName || '---'}
        </Typography>
      ),
    }),

    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: true,
      cell: info => {
        const status = info?.row?.original.status;
        return <Chip label={(status as StatusType) || '--'} intent={getStatusChipIntent(status)} size="small" />;
      },
    }),

    columnHelper.accessor('seatId', {
      header: 'Seat ID',
      enableSorting: true,
      cell: info => (
        <Typography length={30} variant="body-medium">
          {info?.row?.original.seatId || '--'}
        </Typography>
      ),
    }),

    columnHelper.accessor('seatDescription', {
      header: 'Seat Description',
      enableSorting: true,
      cell: info => (
        <Typography length={30} variant="body-medium">
          {info?.row?.original.seatDescription || '--'}
        </Typography>
      ),
    }),

    columnHelper.accessor('pixelId', {
      header: 'Pixel ID',
      enableSorting: true,
      cell: info => (
        <Typography length={30} variant="body-medium">
          {info?.row?.original.pixelId || '--'}
        </Typography>
      ),
    }),

    columnHelper.accessor('brands', {
      header: 'Advertiser Access',
      enableSorting: true,
      cell: info => {
        const row = info.row.original;
        const firstAccess = row.brands?.[0];

        if (row.brands?.length === 0) {
          return <Typography variant="body-medium">All</Typography>;
        }

        return <OverflowList title={firstAccess?.name || 'All'} items={row.brands?.map(item => item.name) || []} />;
      },
    }),
  );

  if (hasEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        enableSorting: false,
        meta: {
          hidden: !hasEditAccess,
        },
        size: 40,
        cell: info => {
          const row = info?.row?.original;
          const isActive = row.status === StatusType.Active;
          const canEditOrDuplicate = !!row?.seatId && String(row.seatId).trim() !== '' && !isInternalSeatRow(row);

          const items: MoreMenuItem[] = [
            ...(canEditOrDuplicate
              ? [
                  {
                    id: 'edit-seat',
                    label: 'Edit',
                    onClick: () => handleEdit(row),
                  },
                ]
              : []),
            {
              id: 'toggle-seat-status',
              label: isActive ? 'Disable' : 'Enable',
              variant: isActive ? 'danger' : 'brand',
              onClick: () => handleDisable(row),
            },
          ];

          return <MoreMenu items={items} />;
        },
      }),
    );
  }

  return columns;
};
