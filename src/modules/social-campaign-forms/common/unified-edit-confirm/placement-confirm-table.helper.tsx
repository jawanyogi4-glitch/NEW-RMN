import { Typography, carterColors, createColumnHelper, type ColumnDef } from 'carter-dsl';
import { PlacementConfirmItem } from './unified-edit-confirm.types';
import styles from './unified-edit-confirm.module.scss';

const columnHelper = createColumnHelper<PlacementConfirmItem>();

export const getPlacementConfirmColumns = (
  channelHeader: 'Channel' | 'Channels' = 'Channel',
): ColumnDef<PlacementConfirmItem, unknown>[] =>
  [
    columnHelper.accessor('placementName', {
      header: 'Placement Name',
      meta: { label: 'Placement Name', align: 'start' },
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" color={carterColors['text-primary']}>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.display({
      id: 'channel',
      header: channelHeader,
      meta: { label: channelHeader, align: 'end' },
      enableSorting: false,
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className={styles.channel_cell}>
            {item.logoUrl ? <img src={item.logoUrl} alt="" width={18} height={18} /> : null}
          </div>
        );
      },
    }),
  ] as ColumnDef<PlacementConfirmItem, unknown>[];
