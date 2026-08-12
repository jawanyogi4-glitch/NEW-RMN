import { Button, ColumnDef, createColumnHelper, HyperLink, Typography } from 'carter-dsl';
import { AdSlot } from 'types';
import ROUTES from '@/common/routes';
import { toTitleCase } from '@/common/helpers';
import { FileTextIcon } from '@/lib/icons';

type TGetPlacementAdUnitColumns = {
  hasInventoryEditAccess?: boolean;
  createEditForm?: boolean;
  onAdUnitDetailsClick: (row: AdSlot) => void;
};

export const getPlacementAdUnitColumns = (props: TGetPlacementAdUnitColumns) => {
  const { hasInventoryEditAccess, createEditForm, onAdUnitDetailsClick } = props;
  const columnHelper = createColumnHelper<AdSlot>();
  const columns: ColumnDef<AdSlot, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      header: 'Ad unit',
      cell: info =>
        hasInventoryEditAccess ? (
          <HyperLink
            href={`${ROUTES.INVENTORY.EDIT_AD_UNIT}/${info.row.original.id}`}
            variant="body-strong"
            length={30}
          >
            {info.getValue() ?? ''}
          </HyperLink>
        ) : (
          <Typography variant="body-medium" length={30}>
            {info.getValue() ?? ''}
          </Typography>
        ),
      size: 210,
      enableSorting: true,
    }),
    columnHelper.accessor('platformName', {
      header: 'Platform',
      cell: info => <Typography variant="body-default">{info.getValue()}</Typography>,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('slotType', {
      header: 'Ad Type',
      cell: info => <Typography variant="body-default">{toTitleCase(info.getValue())}</Typography>,
      size: 120,
      enableSorting: true,
    }),
  );

  columns.push(
    columnHelper.display({
      id: createEditForm ? 'details' : 'options',
      header: 'Details',
      size: 80,
      cell: ({ row }) => (
        <Button
          type="button"
          variant="tertiary"
          size="small"
          data-testid="placement-ad-unit-details"
          aria-label="Ad unit details"
          startIcon={<FileTextIcon size={16} />}
          onClick={event => {
            // Row click toggles selection inside the ad unit Select table
            event.stopPropagation();
            onAdUnitDetailsClick(row.original);
          }}
        />
      ),
    }),
  );

  return columns;
};
