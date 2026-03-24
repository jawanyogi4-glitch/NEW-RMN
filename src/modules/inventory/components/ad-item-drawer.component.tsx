import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { ColumnToggle, DataTable, PriorityFilters, Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import { STATUS_OPTIONS } from '@/common/picker-options';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import styles from '../styles/ad-item-drawer.module.scss';
import { getAdItemDrawerColumns, TAdSlotAdItemMapping } from '../helpers/inventory-column.helper';

interface IAdItemDrawerProps {
  id: string;
  handleClose: () => void;
}

const AdItemDrawer = (props: IAdItemDrawerProps) => {
  const { id, handleClose } = props;
  const adSlotService = useMemo(() => new AdSlotService(), []);
  const statusOptions = STATUS_OPTIONS.filter(item => item.value !== 'all');
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { enableColumnHiding } = useConfigs();

  const [adItemList, setAdItemList] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<{ label: string; value: string }>();

  const { data, isLoading } = useSWR({ key: 'adSlotById', id }, () => adSlotService.getAdSlotById(id), {
    onSuccess: res => {
      if (res.adItemAdSlotMapping) {
        setAdItemList(res.adItemAdSlotMapping);
      }
    },
  });

  useEffect(() => {
    if (data?.adItemAdSlotMapping) {
      const newList = data.adItemAdSlotMapping.filter(item =>
        statusFilter?.value
          ? (item as unknown as TAdSlotAdItemMapping).adItemStatus === statusFilter?.value
          : data.adItemAdSlotMapping,
      );
      setAdItemList(newList);
    }
  }, [data?.adItemAdSlotMapping, statusFilter]);

  const columns = getAdItemDrawerColumns({});

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Typography variant="h1-bold">Ad Item Details</Typography>
        <CloseIcon onClick={handleClose} size={18} />
      </div>
      <div className={styles.body}>
        <div className={styles.filters}>
          <PriorityFilters
            options={statusOptions}
            mode="single"
            placeholder="Select Status"
            initialValue={statusFilter}
            onChange={data => setStatusFilter(data)}
          />
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
        </div>
        <DataTable
          columns={columns}
          loading={isLoading}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={handleColumnVisibilityChange}
          data={(adItemList as any) ?? []}
          // fallback={AD_UNIT_STATIC_MESSAGES.adSlotAdItemFallback}
          fixedColumns={{ left: 1 }}
        />
      </div>
    </div>
  );
};

export default AdItemDrawer;
