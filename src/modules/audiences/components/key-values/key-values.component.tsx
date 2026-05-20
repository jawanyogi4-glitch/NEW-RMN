import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { AudienceTargetKeyValues, StatusType } from 'types';
import { Button, ColumnToggle, DataTable, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import { AlertCircleIcon } from '@/lib/icons';
import { colors } from '@/lib/material-ui/theme';
import AudienceService from '@/services/audience/audience.service';
import useDialog from '@/contexts/dialog/dialog.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import { useTheme } from '@/contexts/theme/useTheme.hook';
import useDateParser from '@/common/hooks/data-parser.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import logger from '@/common/logger';
import { getKeyValueColumns } from '@/modules/audiences/helper/key-value-column.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { getSortBy } from '@/common/data-table.helper';
import styles from '../../styles/key-values-comp.module.scss';

const KeyValuesComponent: React.FC = () => {
  const router = useRouter();
  const selectedColor = useTheme();
  const { showDialog } = useDialog();
  const { getParsedDate } = useDateParser();
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const audienceService = useMemo(() => new AudienceService(), []);
  const { permission } = useUser();
  const hasAudienceEditAccess = permission?.AUDIENCE_KEYS_VALUES.fullAccess;

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'typeId', defaultValue: 'all' },
    { key: 'statusId', defaultValue: 'all' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const { data, isValidating, mutate } = useSWR({ key: 'getKeyValues', filters }, payload => {
    const { pageNo, pageSize, search, statusId: status, typeId: type, sortType, sortBy } = payload.filters;
    return audienceService.getKeyValues({
      page: Number(pageNo),
      pageSize: Number(pageSize),
      filters: {
        search,
        status: status !== 'all' ? status : undefined,
        type: type !== 'all' ? type?.toUpperCase() : undefined,
      },
      sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
    });
  });

  const handlePaginationChange = (pageNo: number, pageSize: number, sort?: { id: string; desc: boolean }[]) => {
    updateRegularQuery(
      {
        pageNo,
        pageSize,
        sortBy: sort?.[0]?.id || 'createdAt',
        sortType: sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const showStatusConfirmation = (keyValue: AudienceTargetKeyValues, status: StatusType) => {
    const isActivating = status === StatusType.Active;
    showDialog({
      testId: isActivating ? 'enable-key-dialog' : 'disable-key-dialog',
      title: isActivating ? 'Enable Key/values ?' : 'Disable Key/values ?',
      titleProps: {
        icon: <AlertCircleIcon color={isActivating ? selectedColor.themeColorSecondaryDefault : colors.red400} />,
      },
      message: `This action will ${isActivating ? 'enable' : 'disable'} ${keyValue.name} key/values.`,
      confirmBtnProps: {
        text: isActivating ? 'Yes, Enable' : 'Yes, Disable',
        color: isActivating ? 'info' : 'error',
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: () => {
        audienceService
          .updateKeyValueStatus({ id: keyValue.id, status })
          .then(() => mutate())
          .catch(error => console.error('Error updating status:', error));
      },
      rejectHandler: () => {},
    });
  };

  const handleMultipleStatusUpdate = ({
    selected,
    status,
    resetRowSelection,
  }: {
    selected: any[];
    status: string;
    resetRowSelection: (defaultState?: boolean) => void;
  }) => {
    const dialogProps =
      status === StatusType.Active
        ? {
            testId: 'active-key-dialog',
            title: 'Enable Key/value(s) ?',
            titleProps: {
              icon: <AlertCircleIcon color={selectedColor.themeColorSecondaryDefault} />,
            },
            message: `This action will enable ${selected.length ?? 0} Key/values(s)`,
            confirmBtnProps: {
              text: 'Yes, Enable',
              color: 'info',
            },
          }
        : {
            testId: 'disable-key-dialog',
            title: 'Disable Key/values(s) ?',
            titleProps: {
              icon: <AlertCircleIcon color={colors.red400} />,
            },
            message: `This action will disable ${selected.length ?? 0} Key/values(s)`,
            confirmBtnProps: {
              text: 'Yes, Disable',
              color: 'error',
            },
          };

    showDialog({
      ...dialogProps,
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: () => {
        const variables = selected.filter(item => item.status !== status).map(pair => ({ id: pair.id, status }));

        audienceService
          .updateMultipleKeyValueStatus(variables)
          .then(() => {
            mutate();
            resetRowSelection();
          })
          .catch(err => {
            logger.error(err);
          });
      },
      rejectHandler: () => {},
    });
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'type', mode: 'single' },
      { key: 'status', mode: 'single' },
    ],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, []);

  const columns = getKeyValueColumns({
    hasAudienceEditAccess,
    getParsedDate,
    showStatusConfirmation,
    router,
  });

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.filters}>
          <SearchInput
            key="search-key-value"
            data-testid="search-key-value"
            debounceTime={1000}
            placeholder="Search for Key/values"
            initialValue={filters.search}
            onSearch={search => updateRegularQuery({ search })}
          />
          <PriorityFilters
            key={`type-${router.asPath}`}
            data-testid="key-value-type"
            placeholder="Select Type"
            options={[
              { label: 'All Type', value: 'all' },
              { label: 'Text', value: 'text' },
              { label: 'Numeric', value: 'numeric' },
            ]}
            mode="single"
            initialValue={getFilterQuery('type')}
            onChange={selected => updateFilterQuery('type', selected)}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            mode="single"
            placeholder="Select Status"
            data-testid="key-value-status"
            options={[
              { label: 'All Status', value: 'all' },
              { label: 'Active', value: StatusType.Active },
              { label: 'Inactive', value: StatusType.Inactive },
            ]}
            initialValue={getFilterQuery('status')}
            onChange={selected => updateFilterQuery('status', selected)}
          />
        </div>
        <div className={styles.actions}>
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
        columns={columns as any}
        data={data?.data?.audienceTargetKeyValues?.content ?? []}
        loading={isValidating}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.audienceTargetKeyValues?.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
        }}
        enableRowSelection={hasAudienceEditAccess}
        enableColumnHiding={enableColumnHiding}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        renderActionButton={(selected, rowInstance) => {
          if (selected.length) {
            if (
              selected.some(item => {
                if (!item?.status) return false;
                return [StatusType.Draft, StatusType.Inactive].includes(item.status);
              }) &&
              selected.some(item => item?.status === StatusType.Active)
            ) {
              return <Typography>No Actions Available</Typography>;
            }

            const { resetRowSelection } = rowInstance;

            if (selected.every(item => item?.status === StatusType.Active)) {
              return (
                <Button
                  label="Disable Key/Value"
                  variant="danger"
                  size="small"
                  onClick={() =>
                    handleMultipleStatusUpdate({
                      selected,
                      status: StatusType.Inactive,
                      resetRowSelection,
                    })
                  }
                />
              );
            }
            if (
              selected.every(item => {
                if (!item?.status) return false;
                return [StatusType.Draft, StatusType.Inactive].includes(item.status);
              })
            ) {
              return (
                <Button
                  label="Enable key/value"
                  size="small"
                  onClick={() =>
                    handleMultipleStatusUpdate({
                      selected,
                      status: StatusType.Active,
                      resetRowSelection,
                    })
                  }
                />
              );
            }

            return <Typography>No actions available</Typography>;
          }
          return null;
        }}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default KeyValuesComponent;
