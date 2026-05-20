import { useMemo } from 'react';
import useSWR from 'swr';
import { BulkRequest, BulkRequestError, StatusType } from 'types';
import { Button, ColumnToggle, DataTable, SearchInput } from 'shyftlabs-dsl';
import { DownloadIcon } from '@/lib/icons';
import BulkCampaignService from '@/services/bulk/bulk-campaign/bulk-campaign.service';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { getBulkRequestErrorsListColumns } from '@/modules/campaigns/helpers/bulk-request-columns.helper';
import { triggerDownloadByURL } from '@/common/helpers';
import { getSortBy } from '@/common/data-table.helper';
import styles from './bulk-request-errors.module.scss';

const BulkRequestErrorList = ({ bulkRequestId, data: bulkRequest }: { bulkRequestId: string; data: BulkRequest }) => {
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, updateRegularQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'message' },
    { key: 'statusId', defaultValue: StatusType.Active },
    { key: 'advertiserId' },
    { key: 'userId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const { data, isLoading, isValidating } = useSWR({ key: 'errorList', filters }, payload => {
    const { pageNo, pageSize, sortType, sortBy, message } = payload.filters;
    return bulkCampaignService.bulkRequestError(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
        filters: {
          message,
          bulkRequestId,
        },
      },
      { silent: true },
    );
  });

  const handleDownloadErrorClick = async () => {
    const response = await bulkCampaignService.exportBulkRequestErrors({ bulkRequestId });
    if (response?.exportBulkRequestErrors?.downloadUrl) {
      await triggerDownloadByURL(
        response.exportBulkRequestErrors.downloadUrl,
        response.exportBulkRequestErrors?.fileName as string,
      );
    }
  };

  const columns = getBulkRequestErrorsListColumns();

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            placeholder="Search for Error"
            initialValue={filters.message}
            onSearch={message => updateRegularQuery({ message })}
            data-testid="Search input"
          />
        </div>
        <div className={styles.actions_container}>
          {Number(bulkRequest?.errorCount) > 0 && (
            <Button
              label="Download"
              size="small"
              icon={<DownloadIcon />}
              onClick={handleDownloadErrorClick}
              variant="secondary"
              iconPosition="left"
              data-testid="download-bulk-error-button"
            />
          )}
          <ColumnToggle
            enableColumnHiding={enableColumnHiding}
            columns={columns}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
        </div>
      </div>
      <DataTable
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.bulkRequestError?.content as BulkRequestError[]) ?? []}
        fixedColumns={{ left: 1, right: 1 }}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.bulkRequestError?.totalCount),
          sort: [{ id: filters.sortBy ?? 'name', desc: filters.sortType === '-' }],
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

export default BulkRequestErrorList;
