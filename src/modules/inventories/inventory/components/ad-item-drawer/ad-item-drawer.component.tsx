import React, { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { Select, Table, TableColumnVisibility, type TableRef } from 'carter-dsl';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import { STATUS_OPTIONS } from '@/common/picker-options';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { getAdItemDrawerColumns, TAdSlotAdItemMapping } from '../../helper/ad-unit-list.helper';
import styles from './ad-item-drawer.module.scss';

interface IAdItemDrawerProps {
  adUnitId: string;
}

const AdItemDrawer = (props: IAdItemDrawerProps) => {
  const { adUnitId } = props;
  const tableRef = useRef<TableRef<TAdSlotAdItemMapping>>(null);
  const adSlotService = useMemo(() => new AdSlotService(), []);
  const { enableColumnHiding } = useConfigs();

  const [adItemList, setAdItemList] = useState<TAdSlotAdItemMapping[]>([]);

  const { data, isLoading } = useSWR(
    adUnitId ? { key: 'adSlotById', adUnitId } : null,
    () => adSlotService.getAdSlotById({ id: adUnitId }, { silent: true }),
    {
      onSuccess: res => {
        if (res?.adSlotById?.adItemAdSlotMapping) {
          setAdItemList(res?.adSlotById?.adItemAdSlotMapping);
        }
      },
    },
  );

  const hasAdItems = Number(data?.adSlotById?.adItemAdSlotMapping?.length) > 0;

  const handleFilterChange = (value: string | undefined) => {
    if (value !== undefined && value !== STATUS_OPTIONS[0].value) {
      setAdItemList(
        data?.adSlotById?.adItemAdSlotMapping?.filter(
          item => item.adItemStatus === value,
        ) as unknown as TAdSlotAdItemMapping[],
      );
    } else {
      setAdItemList(data?.adSlotById?.adItemAdSlotMapping as unknown as TAdSlotAdItemMapping[]);
    }
  };

  const columns = getAdItemDrawerColumns();

  return (
    <div className={styles.container}>
      <div className={styles.body}>
        <div className={styles.filters}>
          <Select
            type="single"
            placeholder="Select Status"
            readOnly
            defaultValue={STATUS_OPTIONS[0].value}
            disabled={!hasAdItems}
            onValueChange={handleFilterChange}
            data-testid="ad-item-status-filter"
            list={
              {
                options: STATUS_OPTIONS.map(option => ({
                  label: option.label,
                  value: String(option.value),
                })),
              } as never
            }
          />
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
        </div>
        <Table ref={tableRef} columns={columns} loading={isLoading} data={adItemList} fixedColumns={{ left: 1 }} />
      </div>
    </div>
  );
};

export default AdItemDrawer;
