import React, { ChangeEventHandler, useEffect, useMemo, useRef, useState } from 'react';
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
import { Advertiser, InputMaybe } from 'types';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { useParentCompanyForDropdown } from '@/contexts/parent-companies/parent-company.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import { getSortBy } from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { MoreVerticalIcon } from '@/lib/icons';
import {
  getAdvertiserBulkActionItems,
  getAdvertiserFilterGroups,
  getAdvertiserFilterUpdates,
  getAdvertiserFilterValue,
  getAdvertiserListColumns,
  showUpdateAdvertiserStatusDialog,
} from '../../helper/advertiser-list.helper';
import UsersDrawer from '../../components/users-drawer/users-drawer.component';
import styles from './advertiser-list.module.scss';

const SelectionSync = ({
  selected,
  onChange,
}: {
  selected: Advertiser[];
  onChange: (selected: Advertiser[]) => void;
}) => {
  useEffect(() => {
    onChange(selected);
  }, [selected, onChange]);
  return null;
};

const AdvertiserList = () => {
  const tableRef = useRef<TableRef<Advertiser>>(null);
  const { enableColumnHiding } = useConfigs();
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const { permission } = useUser();
  const { platformScope } = useAccountFeatures();
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const selectedAdvertiser = useRef<Advertiser | null>(null);
  const [selectedAdvertisers, setSelectedAdvertisers] = useState<Advertiser[]>([]);

  const {
    parentCoList: parentCompanyList,
    isLoading: isLoadingParentCompany,
    totalCount: parentCompanyTotalCount,
    handleScroll: handleParentCompanyScroll,
    handleSearch: handleParentCompanySearch,
  } = useParentCompanyForDropdown();

  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateMultipleFilterQueries } =
    useQueryHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'name' },
    { key: 'statusId' },
    { key: 'typeId' },
    { key: 'parentCompanyId' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const handleSelectionChange = (selected: Advertiser[]) => {
    setSelectedAdvertisers(prev => {
      if (
        prev.length === selected.length &&
        prev.every((item, index) => item.id === selected[index]?.id && item.status === selected[index]?.status)
      ) {
        return prev;
      }
      return selected;
    });
  };

  const handleAdvertiserDrawerOpen = (dataRow: Advertiser) => {
    selectedAdvertiser.current = dataRow;
    setIsDrawerOpen(true);
  };

  const handleDrawerClose = () => {
    selectedAdvertiser.current = null;
    setIsDrawerOpen(false);
  };

  const columns = getAdvertiserListColumns({
    hasAdvertiserEditAccess: permission?.ADVERTISER_MANAGEMENT.fullAccess,
    handleAdvertiserDrawerOpen,
    handleUpdateStatus: advertiser =>
      showUpdateAdvertiserStatusDialog({
        advertiser,
        advertiserService,
        onSuccess: getAllAdvertisersMutate,
      }),
    hasOffsiteAccess: platformScope.offsite,
  });

  const {
    data,
    isValidating,
    mutate: getAllAdvertisersMutate,
  } = useSWR(
    {
      key: 'advertisers',
      filters,
    },
    payload => {
      const {
        pageNo,
        pageSize,
        name,
        typeId: type,
        statusId: status,
        parentCompanyId: parentCompanyIds,
        sortType,
        sortBy,
      } = payload.filters;
      return advertiserService.getRestrictedAdvertisersList(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            name,
            parentCompanyIds:
              parentCompanyIds === 'all' ? undefined : (parentCompanyIds as unknown as InputMaybe<string[]>),
            type: type === 'all' ? undefined : type,
            status: status === 'all' ? undefined : status,
          },
          sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
        },
        { silent: true },
      );
    },
  );

  const handleSearchChange: ChangeEventHandler<HTMLInputElement> = event => {
    const name = event.target.value.trim();
    if (name === (getRegularQuery('name') || '')) return;
    updateRegularQuery({ name });
  };

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(getAdvertiserFilterUpdates({ value }));
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id ?? 'createdAt',
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const filterGroups = useMemo(
    () =>
      getAdvertiserFilterGroups({
        parentCompanyList: parentCompanyList as { label: string; value: string }[],
        parentCompanyTotalCount,
        isLoadingParentCompany,
        onParentCompanySearch: handleParentCompanySearch,
        onParentCompanyLoadMore: handleParentCompanyScroll,
      }),
    [
      parentCompanyList,
      parentCompanyTotalCount,
      isLoadingParentCompany,
      handleParentCompanySearch,
      handleParentCompanyScroll,
    ],
  );

  const filterValue = useMemo(() => getAdvertiserFilterValue({ getFilterQuery }), [getFilterQuery]);
  const hasBulkAccess = permission?.ADVERTISER_MANAGEMENT.fullAccess;
  const bulkActionItems = getAdvertiserBulkActionItems({
    selected: selectedAdvertisers,
    advertiserService,
    onSuccess: () => {
      tableRef.current?.table.resetRowSelection();
      setSelectedAdvertisers([]);
      getAllAdvertisersMutate();
    },
  });

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="search-advertiser"
          placeholder="Search advertisers"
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
            triggerAriaLabel="Advertiser filters"
          />
          {hasBulkAccess && (
            <MoreMenu
              triggerAriaLabel="Advertiser table actions"
              trigger={
                <Button
                  variant="secondary"
                  size="medium"
                  endIcon={<MoreVerticalIcon />}
                  disabled={bulkActionItems.length === 0}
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
        enableRowSelection={hasBulkAccess}
        tableTitle={({ totalCount, selected }) => (
          <>
            <SelectionSync selected={selected} onChange={handleSelectionChange} />
            <Typography>{`Advertisers Found: ${totalCount || '--'}`}</Typography>
          </>
        )}
        fixedColumns={{ left: 1, right: 1 }}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.advertisers.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
        }}
        loading={isValidating}
        data={(data?.advertisers.content as Advertiser[]) || []}
        onPaginationChange={handlePaginationChange}
      />

      <Drawer
        open={isDrawerOpen}
        drawerWidth="md"
        onOpenChange={open => {
          if (!open) handleDrawerClose();
        }}
        header={{
          title: 'Assigned Users',
          description: 'Users with access to this advertiser',
          onClose: handleDrawerClose,
        }}
      >
        <UsersDrawer advertiser={selectedAdvertiser.current} />
      </Drawer>
    </div>
  );
};

export default AdvertiserList;
