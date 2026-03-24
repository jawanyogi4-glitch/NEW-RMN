import { Typography, ColumnDef, createColumnHelper, Button, Tooltip } from 'shyftlabs-dsl';
import { AdSlot, PageCategory, Placement, SlotType } from 'types';
import { PlusIcon } from '@/lib/icons';
import { AdItemUnitType } from '@/common/constants';
import styles from '../styles/sections/common/ad-unit-placement-field.module.scss';

export type PageAdUnitOption = {
  type: AdItemUnitType;
  item: { name: string; status?: boolean; id: string | number };
  id: string | number;
};

type PlacementColumnOptions = {
  handleAdUnitClick: (item: Placement) => void;
  handleAddClick: (item: Placement) => void;
  isAlreadyAdded: (item: Placement) => boolean;
};

export const getPlacementColumnForAdItemForm = ({
  handleAdUnitClick,
  handleAddClick,
  isAlreadyAdded,
}: PlacementColumnOptions) => {
  const columnHelper = createColumnHelper<Placement>();
  const columns: ColumnDef<Placement, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      enableSorting: false,

      header: 'Name',
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    columnHelper.display({
      enableSorting: false,

      header: 'Composition',
      cell: ({ row: { original: row } }) => (
        <Button label="See Ad Units" variant="text-only" size="small" onClick={() => handleAdUnitClick(row)} />
      ),
    }),
    columnHelper.display({
      enableSorting: false,

      header: 'Add',
      cell: ({ row: { original: row } }) => (
        <Tooltip title={isAlreadyAdded(row) ? 'Placement already added' : undefined} placement="top">
          <span>
            <Button
              variant="tertiary"
              disabled={isAlreadyAdded(row)}
              icon={<PlusIcon />}
              size="small"
              onClick={() => handleAddClick(row)}
            />
          </span>
        </Tooltip>
      ),
    }),
  );
  return columns;
};

type AdSlotColumnOptions = {
  handleAddClick: (item: AdSlot) => void;
  isAlreadyAdded: (item: AdSlot) => boolean;
};

export const getAdUnitColumnsForAdItemForm = ({ handleAddClick, isAlreadyAdded }: AdSlotColumnOptions) => {
  const columnHelper = createColumnHelper<AdSlot>();
  const columns: ColumnDef<AdSlot, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      enableSorting: false,
      header: 'Name',
      cell: ({ getValue, row: { original: row } }) => (
        <div className={styles.selected_table_name}>
          <Typography trimLength={20}>{getValue()}</Typography>
          <Tooltip title={row.status ? 'Active' : 'Inactive'} placement="top">
            <div className={styles.activity_dot} data-live={row.status} />
          </Tooltip>
        </div>
      ),
    }),
    columnHelper.accessor('pageType', {
      enableSorting: false,

      header: 'Page Type',
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    columnHelper.display({
      enableSorting: false,

      header: 'Creative Size',
      cell: ({ row: { original: row } }) => (
        <Typography>{row.slotType !== SlotType.Display ? 'Fluid Size' : row.adSize}</Typography>
      ),
    }),
    columnHelper.display({
      enableSorting: false,

      header: 'Add',
      cell: ({ row: { original: row } }) => (
        <Tooltip title={isAlreadyAdded(row) ? 'Ad Unit already added' : undefined} placement="top">
          <span>
            <Button
              variant="tertiary"
              disabled={isAlreadyAdded(row)}
              icon={<PlusIcon />}
              size="small"
              onClick={() => handleAddClick(row)}
              data-testid="aditem-plus-icon"
            />
          </span>
        </Tooltip>
      ),
    }),
  );
  return columns;
};

export type PageCategoryWithExact = PageCategory & { isExact?: boolean; isGenerated?: boolean };
