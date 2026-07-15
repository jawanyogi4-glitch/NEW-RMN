import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { AlertTriangleIcon } from 'lucide-react';
import { Drawer } from '@mui/material';
import { AdSlot, SlotType, StatusType } from 'types';
import { DataTable, Button, SearchInput, PriorityFilters, carterColors, Typography, ColumnToggle } from 'shyftlabs-dsl';
import useUser from '@/contexts/user-data/user-data.hook';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { ADTYPE_FILTER_OPTIONS, STATUS_FILTER_MENU } from '@/common/picker-options';
import { AdUnitDialog } from '@/common/constants';
import usePlatform from '@/contexts/platform/platform.hook';
import useDialog from '@/contexts/dialog/dialog.hook';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import ROUTES from '@/common/routes';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { getSortBy } from '@/common/data-table.helper';
import styles from '../styles/ad-unit-table.module.scss';
import { getAdUnitColumns } from '../helpers/inventory-column.helper';
import AdItemDrawer from './ad-item-drawer.component';

const AdUnitTable = () => {
  const router = useRouter();
  const { user, permission } = useUser();
  const { showDialog } = useDialog();
  const { showAlert } = useAlert();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { getQueriesForAPI, getFilterQuery, updateFilterQuery, getRegularQuery, updateRegularQuery } = useQueryHelper();
  const [adItemDrawer, setAdItemDrawer] = useState(false);
  const [adUnitId, setAdUnitId] = useState('');
  const { enableColumnHiding } = useConfigs();

  const hasInventoryEditAccess = permission?.AD_INVENTORY_PLACEMENTS.fullAccess;

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'name' },
    { key: 'slotType', defaultValue: 'all' },
    { key: 'slotTypeId' },
    { key: 'platformId', defaultValue: 'all' },
    { key: 'status', defaultValue: StatusType.Active },
    { key: 'statusId' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const adSlotService = useMemo(() => new AdSlotService(), []);

  const platformList = usePlatform();

  const platformOptions = useMemo(
    () => [{ label: 'All Platforms', value: 'all' }, ...(platformList || [])],
    [platformList],
  );

  const { data, isLoading, isValidating } = useSWR({ key: 'adUnits', filters }, () => {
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
    return adSlotService.getAllAdSlots({
      page: Number(pageNo),
      pageSize: Number(pageSize),
      filters: {
        name,
        slotType: slotType === 'all' ? null : (slotType as SlotType),
        platformId: platformId === 'all' ? null : platformId,
        status: boolStatus,
      },
      sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
    });
  });

  const handleSingleStatusChange = async (option: { status: boolean }, itemId: string) => {
    try {
      if (user) {
        const response = await adSlotService.statusChangeAdSlotById(itemId, option.status);
        if (response.data) {
          showAlert('Successfully updated ad unit status!', AlertVariant.SUCCESS, 'inventory-disable-success-message');
          setTimeout(() => {
            router.reload();
          }, 1000);
        }
      }
    } catch (error) {
      showAlert(`${(error as Error).message}`, AlertVariant.ERROR);
    }
  };

  const handleMultiStatusChange = async (checkedItems: AdSlot[], status: boolean) => {
    try {
      const response = await adSlotService.multiStatusChangeAdSlotById(checkedItems, status);
      showAlert(response.msg, AlertVariant.SUCCESS);
      setTimeout(() => {
        router.reload();
      }, 1000);
    } catch (error) {
      showAlert(`${(error as Error).message}`, AlertVariant.ERROR);
    }
  };

  const handlePaginationChange = (pageNo: number, pageSize: number, sort: Array<{ id: string; desc: boolean }>) => {
    updateRegularQuery(
      {
        pageNo,
        pageSize,
        sortBy: sort[0]?.id ?? filters.sortBy,
        sortType: sort[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const handleDisableDialog = (type: string, checkedItems: AdSlot[]) => {
    switch (type) {
      case 'disable':
        showDialog({
          title: AdUnitDialog.disableMulti.title,
          titleProps: {
            icon: <AlertTriangleIcon color={carterColors['red-700']} />,
            className: styles.dialog_title,
          },
          message: AdUnitDialog.disableMulti.message,
          confirmHandler: () => {
            handleMultiStatusChange(checkedItems, false);
          },
          confirmBtnProps: {
            text: AdUnitDialog.disableMulti.confirmBtn,
            testId: 'inventory-confirm-disable-button',
            color: 'error',
            variant: 'contained',
          },
          rejectBtnProps: {
            text: AdUnitDialog.disableMulti.rejectBtn,
            variant: 'outlined',
          },
          rejectHandler: () => {
            return null;
          },
        });
        break;
      case 'enable':
        showDialog({
          title: AdUnitDialog.enableMulti.title,
          message: AdUnitDialog.enableMulti.message,
          confirmHandler: () => {
            handleMultiStatusChange(checkedItems, true);
          },
          confirmBtnProps: {
            text: AdUnitDialog.enableMulti.confirmBtn,
            variant: 'contained',
          },
          rejectBtnProps: {
            text: AdUnitDialog.enableMulti.rejectBtn,
            variant: 'outlined',
          },
          rejectHandler: () => {
            return null;
          },
        });
        break;
      default:
        break;
    }
  };

  const handleAdItemDrawer = () => {
    if (adItemDrawer) {
      setAdItemDrawer(false);
    } else {
      setAdItemDrawer(true);
    }
  };

  const onEditClick = (row: AdSlot) => {
    router.push(`${ROUTES.INVENTORY.EDIT_AD_UNIT}/${row?.id}`);
  };

  const onAdUnitDetailsClick = (row: AdSlot) => {
    setAdUnitId(row.id);
    setAdItemDrawer(true);
  };

  const onStatusChangeClick = (row: AdSlot) => {
    if (row.status) {
      showDialog({
        title: AdUnitDialog.disableSingle.title,
        titleProps: {
          icon: <AlertTriangleIcon color={carterColors['red-700']} />,
          className: styles.dialog_title,
        },
        message: AdUnitDialog.disableSingle.message,
        confirmHandler: () => {
          handleSingleStatusChange({ status: false }, row?.id);
        },
        confirmBtnProps: {
          text: AdUnitDialog.disableSingle.confirmBtn,
          testId: 'inventory-confirm-disable-button',
          color: 'error',
          variant: 'contained',
        },
        rejectBtnProps: {
          text: AdUnitDialog.disableSingle.rejectBtn,
          variant: 'outlined',
        },
        rejectHandler: () => {
          return null;
        },
      });
    } else {
      showDialog({
        title: AdUnitDialog.enableSingle.title,
        message: AdUnitDialog.enableSingle.message,
        confirmHandler: () => {
          handleSingleStatusChange({ status: true }, row?.id);
        },
        confirmBtnProps: {
          text: AdUnitDialog.enableSingle.confirmBtn,
          variant: 'contained',
        },
        rejectBtnProps: {
          text: AdUnitDialog.enableSingle.rejectBtn,
          variant: 'outlined',
        },
        rejectHandler: () => {
          return null;
        },
      });
    }
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'platform', mode: 'single' },
      { key: 'status', mode: 'single' },
      { key: 'slotType', mode: 'single' },
    ],
    { search: filters.name }, // Map name to search for consistency
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(
    [], // no parameters to preserve
    {},
    [],
  );

  const columns = getAdUnitColumns({
    hasInventoryEditAccess,
    onEditClick,
    onAdUnitDetailsClick,
    onStatusChangeClick,
  });

  return (
    <div className={styles.container}>
      <div className={styles.queryContainer}>
        <div className={styles.queryFilterContainer}>
          <SearchInput
            key="search-ad-units"
            name="name"
            placeholder="Search for Ad Unit"
            data-testid="inventory-search-adunit-input"
            initialValue={getRegularQuery('name')}
            debounceTime={1000}
            onSearch={search => updateRegularQuery({ name: search })}
          />
          <PriorityFilters
            key={`platform-${router.asPath}`}
            placeholder="Platform Type"
            initialValue={getFilterQuery('platform')}
            options={platformOptions as any}
            mode="single"
            onChange={selected => updateFilterQuery('platform', selected)}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            placeholder="Status"
            initialValue={getFilterQuery('status')}
            options={STATUS_FILTER_MENU}
            mode="single"
            onChange={selected => updateFilterQuery('status', selected)}
          />
          <PriorityFilters
            key={`slotType-${router.asPath}`}
            placeholder="Ad Type"
            initialValue={getFilterQuery('slotType')}
            options={ADTYPE_FILTER_OPTIONS}
            mode="single"
            onChange={selected => updateFilterQuery('slotType', selected)}
          />
        </div>
        <div className={styles.table_actions}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.adSlots?.totalCount),
          sort: filters.sortBy ? [{ id: filters.sortBy, desc: filters.sortType === '-' }] : undefined,
        }}
        loading={isLoading || isValidating}
        data={(data?.data?.adSlots?.content as AdSlot[]) ?? []}
        enableRowSelection={hasInventoryEditAccess}
        renderActionButton={selectedItems => {
          if (selectedItems.length > 0) {
            if (selectedItems.every(item => item.status === true)) {
              return (
                <Button
                  label="Disable Ad Unit(s)"
                  variant="danger"
                  size="small"
                  data-testid="disable-selected"
                  onClick={() => handleDisableDialog('disable', selectedItems)}
                />
              );
            }
            if (selectedItems.every(item => item.status === false)) {
              return (
                <Button
                  label="Enable Ad Unit(s)"
                  variant="secondary"
                  size="small"
                  data-testid="enable-selected"
                  onClick={() => handleDisableDialog('enable', selectedItems)}
                />
              );
            }
            return <Typography variant="body-regular">No Actions Available</Typography>;
          }
          return null;
        }}
        onPaginationChange={handlePaginationChange}
      />

      <Drawer open={adItemDrawer} anchor="right" onClose={handleAdItemDrawer}>
        <AdItemDrawer id={adUnitId} handleClose={handleAdItemDrawer} />
      </Drawer>
    </div>
  );
};

export default AdUnitTable;
