import React from 'react';
import useSWR from 'swr';
import { carterColors, DataTable, SearchInput, Typography } from 'shyftlabs-dsl';
import { YieldGroupAdTagsResponse } from 'types';
import { useQueryHelper } from '@/common/query-helper.hook';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { getYieldIdAdTagsColumns } from '@/modules/yield/yield-helpers/yield-table.helpers';
import YieldDetailsService from '@/services/yield/yield-details.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { showDialog } from '@/redux/actions';
import styles from './yield-id-ad-tags.module.scss';

const YieldIdAdTags = (props: { id: string }) => {
  const yieldService = new YieldDetailsService();

  const { permission } = useUser();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const { getQueriesForAPI, getRegularQuery, updateRegularQuery } = useQueryHelper();
  const { id } = props;

  const hasFullAccess = permission?.YIELD.fullAccess;

  const filters = getQueriesForAPI([
    {
      key: 'pageNo',
      defaultValue: 1,
    },
    {
      key: 'pageSize',
      defaultValue: 10,
    },
    {
      key: 'search',
    },
  ] as const);

  const {
    data,
    isLoading,
    mutate: refetchAdTags,
  } = useSWR(
    {
      key: 'getYieldIdAdTags',
      id,
      filters,
    },
    payload => {
      const { pageNo, pageSize, search } = payload.filters;
      return yieldService.getYieldIdAdTags(
        {
          id: payload.id,
          page: Number(pageNo),
          pageSize: Number(pageSize),
          ...(search && { filters: { name: search } }),
        },
        { silent: true },
      );
    },
  );

  const handleUnlinkClick = (row: YieldGroupAdTagsResponse) => {
    showDialog({
      title: 'Unlink Ad Tag',
      variant: 'danger',
      description: (
        <Typography variant="body-regular" color={carterColors['text-600']}>
          This action will unlink <strong>{row.adTag}</strong> from current yield group. Are you sure you want to
          continue ?
        </Typography>
      ),
      confirmButtonProps: {
        label: 'Yes, Unlink',
        onClick: async () => {
          await yieldService.unlinkAdTagFromYieldGroup({ yieldGroupId: id, adTagId: row.id });
          refetchAdTags();
        },
      },
    });
  };

  const columns = getYieldIdAdTagsColumns({ hasFullAccess, handleUnlinkClick });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            data-testid="search-yield-ad-tag"
            placeholder="Search for ad tags"
            initialValue={getRegularQuery('search')}
            debounceTime={1000}
            onSearch={search => updateRegularQuery({ search })}
          />
        </div>
        <DataTable
          columns={columns}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={handleColumnVisibilityChange}
          enableColumnHiding={false}
          pagination={{
            pageNo: Number(filters.pageNo),
            pageSize: Number(filters.pageSize),
            totalCount: Number(data?.yieldGroupAdTagsById?.totalCount),
          }}
          loading={isLoading}
          data={(data?.yieldGroupAdTagsById?.content as YieldGroupAdTagsResponse[]) || []}
          onPaginationChange={(pageNo, pageSize) => {
            updateRegularQuery(
              {
                pageNo,
                pageSize,
              },
              { resetPage: false },
            );
          }}
        />
      </div>
    </div>
  );
};

export default YieldIdAdTags;
