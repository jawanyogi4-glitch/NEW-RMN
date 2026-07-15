import { useRouter } from 'next/router';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { StatusType, Template } from 'types';
import { Button, carterColors, ColumnToggle, DataTable, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import TemplateService from '@/services/template/template.service';
import { DataTableActions } from '@/types/common';
import logger from '@/common/logger';
import usePlatform from '@/contexts/platform/platform.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import ROUTES from '@/common/routes';
import { PARTIAL_STATUS_OPTIONS, TEMPLATE_SIZE } from '@/common/picker-options';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import { showDialog } from '@/redux/actions';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { getSortBy } from '@/common/data-table.helper';
import styles from '../styles/template-list.module.scss';
import { getTemplateColumns } from '../helper/creatives-column.helper';

const TemplateList = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { getQueriesForAPI, updateRegularQuery, getRegularQuery, updateFilterQuery, getFilterQuery } = useQueryHelper();

  const [shouldFetchPlatforms, setShouldFetchPlatforms] = useState<boolean>(false);
  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'sizeId' },
    { key: 'platformId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const templateService = useMemo(() => new TemplateService(), []);

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllTemplates,
  } = useSWR({ key: 'template-list', filters }, payload => {
    const { pageNo, pageSize, search, statusId: status, sizeId: size, platformId, sortType, sortBy } = payload.filters;
    const platformIds = platformId ? platformId.split(',') : [];
    return templateService.getTemplates(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
        filters: {
          search,
          ...(platformIds.length && { platformIds }),
          ...(status && { status }),
          ...(size && { size }),
        },
      },
      { silent: true },
    );
  });

  const onEditClick = (template: Template) => {
    router.push(`${ROUTES.CREATIVE.EDIT_TEMPLATE}/${template.id}`);
  };

  const onStatusUpdate = (template: Template, status: StatusType) => {
    const isToEnable = status === StatusType.Active;
    showDialog({
      title: isToEnable ? 'Enable Template ?' : 'Disable Template ?',
      description: `This action will ${isToEnable ? 'enable' : 'suspend'} ${template.name} template.`,
      variant: isToEnable ? 'info' : 'danger',
      confirmButtonProps: {
        label: isToEnable ? 'Yes, Enable' : 'Yes, Disable',
        onClick: () =>
          templateService
            .updateTemplateStatus({ id: template.id as string, status })
            .then(() => {
              getAllTemplates();
            })
            .catch(err => {
              logger.error(err);
            }),
      },
      rejectButtonProps: {
        label: 'Cancel',
      },
    });
  };

  const handleMultipleStatusUpdate = ({
    selected,
    status,
    resetRowSelection,
  }: DataTableActions<Template> & { status: StatusType }) => {
    const isToEnable = status === StatusType.Active;
    showDialog({
      title: isToEnable ? 'Enable Template ?' : 'Disable Template ?',
      description: `This action will ${isToEnable ? 'enable' : 'disable'} ${selected.length ?? 0} Template(s)`,
      variant: isToEnable ? 'active' : 'danger',
      confirmButtonProps: {
        label: isToEnable ? 'Yes, Enable' : 'Yes, Disable',
        onClick: () => {
          const variables = selected
            .filter(item => item.status !== status)
            .map(template => ({ id: template.id as string, status }));
          templateService
            .updateMultipleTemplateStatus(variables)
            .then(() => {
              getAllTemplates();
              resetRowSelection();
            })
            .catch(err => {
              logger.error(err);
            });
        },
      },
      rejectButtonProps: {
        title: 'Cancel',
      },
    });
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'size', mode: 'single' },
      { key: 'status', mode: 'single' },
      { key: 'platform', mode: 'multiple' },
    ],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, []);

  const columns = getTemplateColumns({
    hasFullAccess: permission?.CREATIVE_TEMPLATE.fullAccess,
    onEditClick,
    onStatusUpdate,
  });

  const platformsList = usePlatform({ blockAPI: !shouldFetchPlatforms, silent: true });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            key="search-template-list"
            placeholder="Search for Templates"
            initialValue={getRegularQuery('search')}
            onSearch={search => {
              updateRegularQuery({ search });
            }}
            data-testid="creative-template-search-input"
          />
          <PriorityFilters
            key={`size-${router.asPath}`}
            mode="single"
            placeholder="Template Size"
            fallback="All Sizes"
            options={TEMPLATE_SIZE}
            initialValue={getFilterQuery('size')}
            onChange={selected => updateFilterQuery('size', selected)}
          />
          <PriorityFilters
            key={`platform-${router.asPath}`}
            mode="multiple"
            placeholder="Platforms"
            fallback="All Platforms"
            onFocus={() => {
              if (!shouldFetchPlatforms) {
                setShouldFetchPlatforms(true);
              }
            }}
            options={platformsList}
            initialValue={getFilterQuery('platform', 'multiple')}
            onChange={selected => updateFilterQuery('platform', selected)}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            mode="single"
            placeholder="Status"
            fallback="All Status"
            options={PARTIAL_STATUS_OPTIONS}
            initialValue={getFilterQuery('status')}
            onChange={selected => updateFilterQuery('status', selected)}
          />
        </div>

        <div className={styles.table_actions}>
          <ColumnToggle
            columnVisibility={columnVisibility}
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
        </div>
      </div>
      <DataTable
        loading={isLoading || isValidating}
        columns={columns}
        enableRowSelection={permission?.CREATIVE_TEMPLATE.fullAccess}
        data={(data?.content as Array<Template>) ?? []}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: filters.sortBy ? [{ id: filters.sortBy, desc: filters.sortType === '-' }] : undefined,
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
        renderActionButton={(selected, rowInstance) => {
          if (selected.length > 0) {
            const { resetRowSelection } = rowInstance;
            return (
              <div className={styles.table_actions}>
                {selected.some(item => item.status === StatusType.Active) &&
                  selected.some(item => item.status === StatusType.Inactive) && (
                    <Typography>No Actions Available</Typography>
                  )}
                {selected.every(item => item.status === StatusType.Inactive) && (
                  <Button
                    label="Enable Template"
                    variant="active"
                    style={{ color: carterColors['brand-700'] }}
                    size="small"
                    onClick={() =>
                      handleMultipleStatusUpdate({ selected, status: StatusType.Active, resetRowSelection })
                    }
                  />
                )}
                {selected.every(item => item.status === StatusType.Active) && (
                  <Button
                    label="Disable Template"
                    variant="danger"
                    size="small"
                    onClick={() =>
                      handleMultipleStatusUpdate({ selected, status: StatusType.Inactive, resetRowSelection })
                    }
                  />
                )}
              </div>
            );
          }
        }}
      />
    </div>
  );
};

export default TemplateList;
