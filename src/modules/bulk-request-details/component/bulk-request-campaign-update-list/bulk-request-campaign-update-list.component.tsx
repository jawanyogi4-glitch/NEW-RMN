import { useMemo } from 'react';
import useSWR from 'swr';
import { BulkRequestCampaignUpdate } from 'types';
import { SearchInput, DataTable, ColumnToggle, ColumnDef } from 'shyftlabs-dsl';
import BulkCampaignService from '@/services/bulk/bulk-campaign/bulk-campaign.service';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { getBulkRequestCampaignUpdateListColumns } from '@/modules/campaigns/helpers/bulk-request-columns.helper';
import { getSortBy } from '@/common/data-table.helper';
import styles from '../bulk-request-errors/bulk-request-errors.module.scss';
import { BulkRequestMode, BulkRequestModeEnum, ModuleTypes } from '../../helpers/bulk-request.helper';

const BulkRequestCampaignUpdateList = ({
  bulkRequestId,
  title,
  searchBy,
  module,
  fileName: _fileName = '',
  bulkRequestMode: bulkRequestMode, // from details level – use when differentiating create vs update
}: {
  bulkRequestId: string;
  title: string;
  searchBy: string;
  module: ModuleTypes;
  isCompleted?: boolean;
  fileName?: string;
  onSelectionChange?: (
    module: ModuleTypes,
    count: number,
    getSelectedRows: () => BulkRequestCampaignUpdate[],
    reset: () => void,
  ) => void;
  /** Create vs update – from details level (import vs update based on click/upload). */
  bulkRequestMode?: BulkRequestMode;
}) => {
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, updateRegularQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 50 },
    { key: searchBy, defaultValue: '' },
    { key: 'module', defaultValue: module },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'updatedAt' },
  ] as const);

  const { data, isLoading, isValidating } = useSWR(
    {
      key: `bulkRequestCampaignUpdateList-${bulkRequestId}-${bulkRequestMode}`,
      bulkRequestId,
      filters,
      bulkRequestMode: bulkRequestMode as BulkRequestMode,
    },
    async payload => {
      const { pageNo, pageSize, sortType, sortBy, module: moduleFilter } = payload.filters;
      const searchValue = payload.filters[searchBy];
      const filtersPayload = {
        bulkRequestId,
        module: moduleFilter as string,
        ...(searchValue != null && searchValue !== '' ? { [searchBy]: searchValue } : {}),
      };
      const opts = { silent: true };

      if (payload.bulkRequestMode === BulkRequestModeEnum.Update) {
        const result = await bulkCampaignService.bulkRequestCampaignUpdate(
          {
            page: Number(pageNo),
            pageSize: Number(pageSize),
            sort: getSortBy(columns, sortType as string, sortBy as string, 'updatedAt'),
            filters: filtersPayload,
          },
          opts,
        );
        return {
          content: (result.bulkRequestCampaignUpdate.content ?? []).filter(Boolean),
          totalCount: result.bulkRequestCampaignUpdate.totalCount,
        };
      }
      const result = await bulkCampaignService.bulkRequestCampaigns(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          sort: getSortBy(columns, sortType as string, sortBy as string, 'updatedAt'),
          filters: filtersPayload,
        },
        opts,
      );
      return {
        content: (result.bulkRequestCampaign.content ?? []).filter(Boolean),
        totalCount: result.bulkRequestCampaign.totalCount,
      };
    },
  );

  const columns = useMemo(
    () => getBulkRequestCampaignUpdateListColumns(module, bulkRequestMode),
    [module, bulkRequestMode],
  );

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
        columns={columns as ColumnDef<BulkRequestCampaignUpdate>[]}
        data={(data?.content as BulkRequestCampaignUpdate[]) ?? []}
        fixedColumns={{ left: 1, right: 1 }}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        enableRowSelection={false}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: [
            {
              id: (filters.sortBy as string) ?? 'updatedAt',
              desc: String(filters.sortType) === '-',
            },
          ],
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

export default BulkRequestCampaignUpdateList;
