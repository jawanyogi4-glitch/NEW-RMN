import { ColumnToggle, DataTable, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import useSWR from 'swr';
import { SspStatusType, SupplySidePlatform } from 'types';
import { useRouter } from 'next/router';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { useQueryHelper } from '@/common/query-helper.hook';
import YieldService from '@/services/yield/yield.service';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { getSSPListColumns } from '@/modules/yield/ssp-helpers/ssp-list.helper';
import { showAlert, showDialog } from '@/redux/actions';
import useUser from '@/contexts/user-data/user-data.hook';
import ROUTES from '@/common/routes';
import { convertToTitleCase } from '@/common/helpers';
import { getSortBy } from '@/common/data-table.helper';
import styles from './ssp-list.module.scss';

const SSPList = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();
  const yieldService = useMemo(() => new YieldService(), []);
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'statusId' },
  ] as const);

  const {
    data,
    isLoading,
    mutate: refetchSSPs,
  } = useSWR(
    {
      key: 'get-all-ssp-tab',
      filters,
    },
    payload => {
      const { pageNo, pageSize, search, statusId: status } = payload.filters;
      return yieldService.getAllSSPs(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            search,
            status,
          },
          sort: getSortBy(columns, filters.sortType as string, filters.sortBy as string, 'createdAt'),
        },
        { silent: true },
      );
    },
  );

  const onStatusClick = async (row: SupplySidePlatform, status: SspStatusType) => {
    const title = `${convertToTitleCase(status)} Supply Side Platform`;
    const isToActive = status === SspStatusType.Active;
    showDialog({
      title,
      variant: isToActive ? 'active' : 'danger',
      description: (
        <Typography>
          This action will {isToActive ? 'enable' : 'disable'} <strong>{row.sspName}</strong> Supply Side Platform Are
          you sure you would like to proceed?
        </Typography>
      ),
      confirmButtonProps: {
        label: `Yes, Continue`,
        onClick: () => {
          yieldService
            .updateSSPStatus({ id: row.id, status })
            .then(resp => {
              if (resp?.updateSupplySidePlatformStatus.id) {
                refetchSSPs();
                showAlert({
                  title: 'Supply Side Platform status updated successfully',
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

  const onEditClick = (row: SupplySidePlatform) => {
    router.push(`${ROUTES.YIELD.SSP_CONFIGURE}/${row.id}`);
  };

  const columns = getSSPListColumns({ onStatusClick, onEditClick, actionable: permission?.YIELD.fullAccess });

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

  return (
    <div className={styles.container}>
      <div className={styles.filter_container}>
        <div className={styles.left_filters}>
          <SearchInput
            placeholder="Search SSP"
            initialValue={filters.search}
            onSearch={search => updateRegularQuery({ search })}
          />
          <PriorityFilters
            mode="single"
            placeholder="Status"
            initialValue={getFilterQuery('status')}
            options={Object.values(SspStatusType).map(item => ({ label: convertToTitleCase(item), value: item }))}
            onChange={value => updateFilterQuery('status', value as any)}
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
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        loading={isLoading}
        data={(data?.content as SupplySidePlatform[]) || []}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default SSPList;
