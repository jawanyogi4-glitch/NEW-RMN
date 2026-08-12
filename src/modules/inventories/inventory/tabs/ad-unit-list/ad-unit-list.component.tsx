import React, { ChangeEventHandler, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import {
  Button,
  Drawer,
  MoreMenu,
  SearchField,
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  type TableFilterValue,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import { AdSlot } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import usePlatform from '@/contexts/platform/platform.hook';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import ROUTES from '@/common/routes';
import { useQueryHelper } from '@/common/query-helper.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { getSortBy } from '@/common/data-table.helper';
import { MoreVerticalIcon } from '@/lib/icons';
import {
  getAdUnitBulkActionItems,
  getAdUnitColumns,
  getAdUnitFilterGroups,
  getAdUnitFilterUpdates,
  getAdUnitFilterValue,
  showBulkUpdateAdUnitStatusDialog,
  showUpdateAdUnitStatusDialog,
} from '../../helper/ad-unit-list.helper';
import AdItemDrawer from '../../components/ad-item-drawer/ad-item-drawer.component';
import styles from './ad-unit-list.module.scss';

const AdUnitList = () => {
  const router = useRouter();
  const tableRef = useRef<TableRef<AdSlot>>(null);
  const { permission } = useUser();
  const { getQueriesForAPI, getFilterQuery, getRegularQuery, updateRegularQuery, updateMultipleFilterQueries } =
    useQueryHelper();
  const [adItemDrawer, setAdItemDrawer] = useState(false);
  const [adUnitId, setAdUnitId] = useState('');
  const [selectedAdUnits, setSelectedAdUnits] = useState<AdSlot[]>([]);
  const { enableColumnHiding } = useConfigs();

  const hasInventoryEditAccess = permission?.AD_INVENTORY_PLACEMENTS.fullAccess;

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'name' },
    { key: 'slotTypeId' },
    { key: 'platformId', defaultValue: 'all' },
    { key: 'statusId' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const adSlotService = useMemo(() => new AdSlotService(), []);
  const platformList = usePlatform({ silent: true });

  const platformOptions = useMemo(
    () => (platformList || []).map(item => ({ label: item.label, value: String(item.value) })),
    [platformList],
  );

  const handleSelectionChange = (selected: AdSlot[]) => {
    setSelectedAdUnits(prev => {
      if (
        prev.length === selected.length &&
        prev.every((item, index) => item.id === selected[index]?.id && item.status === selected[index]?.status)
      ) {
        return prev;
      }
      return selected;
    });
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id ?? filters.sortBy,
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const handleAdItemDrawerClose = () => {
    setAdItemDrawer(false);
    setAdUnitId('');
  };

  const onEditClick = (row: AdSlot) => {
    router.push(`${ROUTES.INVENTORY.EDIT_AD_UNIT}/${row?.id}`);
  };

  const onAdUnitDetailsClick = (row: AdSlot) => {
    setAdUnitId(row.id);
    setAdItemDrawer(true);
  };

  const columns = getAdUnitColumns({
    hasInventoryEditAccess,
    onEditClick,
    onAdUnitDetailsClick,
    onStatusChangeClick: row =>
      showUpdateAdUnitStatusDialog({
        adUnit: row,
        adSlotService,
        onSuccess: mutateAdUnits,
      }),
  });

  const {
    data,
    isValidating,
    mutate: mutateAdUnits,
  } = useSWR({ key: 'adUnits', filters }, () => {
    const { pageNo, pageSize, name, platformId, slotTypeId: slotType, statusId: status, sortType, sortBy } = filters;
    let boolStatus;
    switch (status) {
      case 'true':
        boolStatus = true;
        break;
      case 'false':
        boolStatus = false;
        break;
      default:
        boolStatus = undefined;
        break;
    }
    return adSlotService.getAllAdSlots(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        filters: {
          name,
          ...(slotType !== 'all' && { slotType }),
          ...(platformId !== 'all' && { platformId }),
          ...(status !== 'all' && { status: boolStatus }),
        },
        sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
      },
      { silent: true },
    );
  });

  const handleSearchChange: ChangeEventHandler<HTMLInputElement> = event => {
    const name = event.target.value.trim();
    if (name === (getRegularQuery('name') || '')) return;
    updateRegularQuery({ name });
  };

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(getAdUnitFilterUpdates({ value }));
  };

  const filterGroups = useMemo(() => getAdUnitFilterGroups({ platformOptions }), [platformOptions]);
  const filterValue = useMemo(() => getAdUnitFilterValue({ getFilterQuery }), [getFilterQuery]);
  const bulkActionItems = getAdUnitBulkActionItems({
    selected: selectedAdUnits,
    onDisable: items =>
      showBulkUpdateAdUnitStatusDialog({
        selected: items,
        enable: false,
        adSlotService,
        onSuccess: () => {
          tableRef.current?.table.resetRowSelection();
          setSelectedAdUnits([]);
          mutateAdUnits();
        },
      }),
    onEnable: items =>
      showBulkUpdateAdUnitStatusDialog({
        selected: items,
        enable: true,
        adSlotService,
        onSuccess: () => {
          tableRef.current?.table.resetRowSelection();
          setSelectedAdUnits([]);
          mutateAdUnits();
        },
      }),
  });

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="inventory-search-adunit-input"
          placeholder="Search for Ad Unit"
          defaultValue={getRegularQuery('name')}
          debounceMs={1000}
          onChange={handleSearchChange}
        />
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={handleFilterChange}
            triggerAriaLabel="Ad unit filters"
          />
          {hasInventoryEditAccess && (
            <MoreMenu
              triggerAriaLabel="Ad unit table actions"
              trigger={
                <Button
                  variant="secondary"
                  size="medium"
                  endIcon={<MoreVerticalIcon />}
                  disabled={bulkActionItems.length === 0}
                  data-testid="inventory-bulk-actions"
                >
                  Actions
                </Button>
              }
              items={bulkActionItems}
            />
          )}
        </div>
      </div>

      <Table
        ref={tableRef}
        columns={columns}
        enableRowSelection={hasInventoryEditAccess}
        onSelectionChange={handleSelectionChange}
        tableTitle={({ totalCount }) => <Typography>{`Items Found: ${totalCount || '--'}`}</Typography>}
        fixedColumns={{ left: 1, right: 1 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.adSlots?.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.data?.adSlots?.content as AdSlot[]) ?? []}
        onPaginationChange={handlePaginationChange}
      />

      <Drawer
        open={adItemDrawer}
        drawerWidth="lg"
        onOpenChange={open => {
          if (!open) handleAdItemDrawerClose();
        }}
        header={{
          title: 'Linked Ad Items',
          onClose: handleAdItemDrawerClose,
        }}
      >
        <AdItemDrawer adUnitId={adUnitId} />
      </Drawer>
    </div>
  );
};

export default AdUnitList;
