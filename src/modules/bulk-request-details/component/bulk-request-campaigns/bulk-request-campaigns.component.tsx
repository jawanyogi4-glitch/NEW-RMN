import { useMemo } from 'react';
import useSWR from 'swr';
import { BulkRequestCampaign } from 'types';
import { SearchInput, DataTable, ColumnToggle } from 'shyftlabs-dsl';
import BulkCampaignService from '@/services/bulk/bulk-campaign/bulk-campaign.service';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { getBulkRequestDetailsListColumns } from '@/modules/campaigns/helpers/bulk-request-columns.helper';
import { getSortBy } from '@/common/data-table.helper';
import styles from '../bulk-request-errors/bulk-request-errors.module.scss';
import { ModuleTypes } from '../../helpers/bulk-request.helper';

const BulkRequestCampaignsList = ({
  bulkRequestId,
  title,
  searchBy,
  module,
}: {
  bulkRequestId: string;
  title: string;
  searchBy: string;
  module: ModuleTypes;
}) => {
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, updateRegularQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: searchBy, defaultValue: '' },
    { key: 'module', defaultValue: module },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const { data, isLoading, isValidating } = useSWR({ key: 'bulkRequestTabsList', filters }, payload => {
    const { pageNo, pageSize, sortType, sortBy, module } = payload.filters;
    return bulkCampaignService.bulkRequestCampaigns(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
        filters: {
          bulkRequestId,
          module: module as string,
          [searchBy]: filters[searchBy],
        },
      },
      { silent: true },
    );
  });

  const columns = getBulkRequestDetailsListColumns(module);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            placeholder={`Search for ${title}`}
            initialValue={filters[searchBy] as string}
            onSearch={name => updateRegularQuery({ [searchBy]: name })}
            data-testid="Search input"
          />
        </div>
        <ColumnToggle
          enableColumnHiding={enableColumnHiding}
          columns={columns}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={handleColumnVisibilityChange}
        />
      </div>
      <DataTable
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.bulkRequestCampaign?.content as BulkRequestCampaign[]) ?? []}
        fixedColumns={{ left: 1, right: 1 }}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        enableRowSelection={false}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.bulkRequestCampaign?.totalCount),
          sort: [{ id: (filters.sortBy as string) ?? 'name', desc: filters.sortType === '-' }],
        }}
        onPaginationChange={(pageNo, pageSize, sort) => {
          updateRegularQuery(
            {
              pageNo,
              pageSize,
              sortBy: sort?.[0]?.id,
              sortType: sort?.[0]?.desc ? '-' : '+',
            },
            { resetPage: false },
          );
        }}
      />
    </div>
  );
};

export default BulkRequestCampaignsList;
