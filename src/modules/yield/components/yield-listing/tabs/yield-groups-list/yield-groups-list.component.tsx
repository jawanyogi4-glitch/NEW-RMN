import { useMemo } from 'react';
import useSWR from 'swr';
import { ColumnToggle, DataTable, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import { YieldGroupBidType, YieldGroupResource, YieldGroupStatusType } from 'types';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { useQueryHelper } from '@/common/query-helper.hook';
import YieldService from '@/services/yield/yield.service';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import { showAlert, showDialog } from '@/redux/actions';
import { getYieldListColumns } from '@/modules/yield/yield-helpers/yield-table.helpers';
import { AD_TYPE_OPTIONS } from '@/common/picker-options';
import { convertToTitleCase } from '@/common/helpers';
import styles from './yield-groups-list.module.scss';

const YieldGroupsList = () => {
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();
  const yieldService = useMemo(() => new YieldService(), []);
  const { permission } = useUser();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'statusId' },
    { key: 'adTypeId' },
    { key: 'bidTypeId' },
  ] as const);

  const { data, isLoading, mutate } = useSWR(
    {
      key: 'getAllYieldsGroups',
      filters,
    },
    payload => {
      const { pageNo, pageSize, search, statusId: status, adTypeId: adType, bidTypeId: bidType } = payload.filters;
      return yieldService.getAllYields(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            search,
            status,
            adType,
            bidType,
          },
          sort: `${filters.sortType}${filters.sortBy}`,
        },
        { silent: true },
      );
    },
  );

  const handlePaginationChange = (pageNo: number, pageSize: number, sort: any) => {
    updateRegularQuery(
      {
        pageNo,
        pageSize,
        sortBy: sort?.[0].id,
        sortType: sort?.[0].desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const onStatusClick = async (row: any, status: string) => {
    const title = `${status} Yield group`;
    showDialog({
      title,
      variant: 'warning',
      description: (
        <Typography>
          This action will {status}
          <strong>{row?.name}</strong> yield, Are you sure you would like to proceed?
        </Typography>
      ),
      confirmButtonProps: {
        label: `Yes, ${status}`,
        onClick: () => {
          yieldService
            .updateYieldStatus({ id: row.id, status })
            .then(resp => {
              if (resp?.updateYieldGroupStatus.id) {
                mutate();
                showAlert({
                  title: 'Yield group status updated successfully',
                  variant: 'success',
                });
              }
            })
            .catch(err => {
              console.error(err);
            });
        },
      },
      rejectButtonProps: {
        label: 'Cancel',
      },
    });
  };

  const columns = getYieldListColumns({
    hasEditAccess: permission?.YIELD.fullAccess,
    onStatusClick,
  });

  return (
    <div className={styles.container}>
      <div className={styles.filter_container}>
        <div className={styles.left_filters}>
          <SearchInput
            placeholder="Search Yield Group"
            initialValue={filters.search}
            onSearch={search => updateRegularQuery({ search })}
          />
          <PriorityFilters
            mode="single"
            placeholder="Status"
            initialValue={getFilterQuery('status')}
            options={Object.values(YieldGroupStatusType).map(item => ({
              label: convertToTitleCase(item),
              value: item,
            }))}
            onChange={value => updateFilterQuery('status', value)}
          />
          <PriorityFilters
            mode="single"
            placeholder="Ad Type"
            initialValue={getFilterQuery('adType')}
            options={AD_TYPE_OPTIONS}
            isOptionEqualToValue={(opt, value) => opt.value === value?.value}
            onChange={value => updateFilterQuery('adType', value)}
          />
          <PriorityFilters
            mode="single"
            placeholder="Bid Type"
            initialValue={getFilterQuery('bidType')}
            options={Object.values(YieldGroupBidType).map(item => ({
              label: item.toUpperCase(),
              value: item,
            }))}
            isOptionEqualToValue={(opt, value) => opt.value === value?.value}
            onChange={value => updateFilterQuery('bidType', value)}
          />
        </div>
        <ColumnToggle
          columns={columns}
          enableColumnHiding={enableColumnHiding}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={handleColumnVisibilityChange}
        />
      </div>
      <DataTable
        columns={columns}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: [{ id: filters.sortBy as string, desc: filters.sortType === '-' }],
        }}
        enableColumnHiding={enableColumnHiding}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        loading={isLoading}
        data={(data?.content as YieldGroupResource[]) || []}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default YieldGroupsList;
