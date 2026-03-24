import { useMemo } from 'react';
import useSWR from 'swr';
import { AdSlot, Placement, SlotType } from 'types';
import { ColumnDef, createColumnHelper, DataTable, Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import { adSizeDisplay, toTitleCase } from '@/common/helpers';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import PageHeader from '@/components/page-header/page-header.component';
import FieldItem from '@/components/field-item/field-item.component';
import styles from '../../../styles/sections/common/ad-unit-list-drawer.module.scss';

interface IUsersDrawerProps {
  handleClose: () => void;
  placement?: Placement;
}

const getAdUnitColumns = () => {
  const columnHelper = createColumnHelper<AdSlot>();
  const columns: ColumnDef<AdSlot, any>[] = [
    columnHelper.accessor('name', {
      enableSorting: false,
      header: 'Ad Unit',
      cell: ({ getValue }) => <Typography trimLength={30}>{getValue()}</Typography>,
    }),
    columnHelper.accessor('pageType', {
      enableSorting: false,
      header: 'Page Type',
      cell: ({ getValue }) => <Typography>{toTitleCase(getValue() ?? '')}</Typography>,
    }),
    columnHelper.display({
      enableSorting: false,
      header: 'Creative Size',
      cell: ({ row: { original: row } }) => (
        <Typography>{row.slotType !== SlotType.Display ? 'Fluid Size' : adSizeDisplay(row.adSize ?? '')}</Typography>
      ),
    }),
  ];
  return columns;
};

const AdUnitListDrawer: React.FC<IUsersDrawerProps> = props => {
  const { handleClose, placement } = props;
  const adSlotService = useMemo(() => new AdSlotService(), []);

  const { data, isLoading, isValidating } = useSWR({ key: 'adUnits', adSlotIds: placement?.adSlotIds }, payload =>
    adSlotService.adSlotsByIds(payload.adSlotIds ?? [], { silent: true }),
  );

  const columns = getAdUnitColumns();

  return (
    <div className={styles.container}>
      <PageHeader title="Placement Composition" ActionComponent={() => <CloseIcon onClick={handleClose} />} />
      <div className={styles.body_container}>
        <FieldItem label="Name" value={placement?.name} />
        <DataTable
          columns={columns}
          loading={isLoading || isValidating}
          data={(data?.data?.adSlotsByIds as Array<AdSlot>) ?? []}
        />
      </div>
    </div>
  );
};

export default AdUnitListDrawer;
