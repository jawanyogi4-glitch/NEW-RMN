import { Button, carterColors, ColumnToggle, DataTable, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { useMemo, useState } from 'react';
import { Moment } from 'moment';
import { Creative, StatusType } from 'types';
import { useRouter } from 'next/router';
import { AD_TYPE_OPTIONS, STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW } from '@/common/picker-options';
import CreativeService from '@/services/creative/creative.service';
import ROUTES from '@/common/routes';
import useUser from '@/contexts/user-data/user-data.hook';
import { getStatusWithLiveFilter, useCreativeHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager, getCommonFilterConfigs } from '@/common/helpers/filter-helper';
import { showAlert, showDialog } from '@/redux/actions';
import logger from '@/common/logger';
import { DataTableActions } from '@/types/common';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { isCampaignActionAllowed } from '@/common/helpers';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { DATE_FORMAT } from '@/common/constants';
import styles from '../styles/creative-list.module.scss';
import { getCreativesColumns } from '../helper/creatives-column.helper';
import DateRangeFilter from '../../../components/date-range-filter/DateRangeFilter.component';

const CreativesList = () => {
  const router = useRouter();
  const { isPublisher, permission, isAdvertiser } = useUser();
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { updateFilterQuery, updateRegularQuery, getFilterQuery, getRegularQuery, getQueriesForAPI } = useQueryHelper();
  const { onDuplicateClick, onSuspendClick, onStatusClick } = useCreativeHelper();
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });
  const [dateFilterKey, setDateFilterKey] = useState(0);
  const creativeService = useMemo(() => new CreativeService(), []);

  const hasFullAccess = isPublisher
    ? permission?.ALL_PUBLISHER_CAMPAIGNS.fullAccess
    : permission?.ALL_ADVERTISER_CAMPAIGNS.fullAccess;

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'adTypeId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllCreatives,
  } = useSWR({ key: 'creatives', filters, selectedDate }, payload => {
    const { pageNo, pageSize, statusId, search, adTypeId, sortType, sortBy } = payload.filters;
    const startDateFilter = selectedDate.startDate
      ? selectedDate.startDate.clone().startOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
      : undefined;
    const endDateFilter = selectedDate.endDate
      ? selectedDate.endDate.clone().endOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
      : undefined;
    return creativeService.getCreatives(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: `${sortType}${sortBy}`,
        filters: {
          search,
          ...getStatusWithLiveFilter(statusId as any),
          ...(adTypeId && { sizeTypes: adTypeId.split(',') }),
          startDateFilter,
          endDateFilter,
        },
      },
      { silent: true },
    );
  });

  const onDetailsClick = (row: Creative) => {
    router.push({
      pathname: `${ROUTES.AD_ITEM.BASE}/${row.adItemId}`,
      query: { creativeId: row.id },
    });
  };

  const handleMultipleSuspendClick = ({ selected, resetRowSelection }: DataTableActions<Creative>) => {
    showDialog({
      title: 'Disable Creative(s) ?',
      variant: 'danger',
      description: `This action will suspend ${selected.length ?? 0} Creative(s).`,
      confirmButtonProps: {
        label: 'Yes, Disable',
        onClick: () => {
          const variables = selected.map(creative => ({ id: creative.id as string, status: StatusType.Inactive }));
          creativeService
            .updateMultipleCreativeStatus(variables)
            .then(() => {
              getAllCreatives();
              resetRowSelection();
            })
            .catch(err => {
              logger.error(err);
            });
        },
      },
      rejectButtonProps: {
        label: 'Cancel',
      },
    });
  };

  const handleMultipleDuplicateClick = ({ selected, resetRowSelection }: DataTableActions<Creative>) => {
    showDialog({
      title: 'Duplicate Creative(s)',
      description: `The selected creative(s) will be duplicated with the same settings as per original one. Are you sure to proceed?`,
      confirmButtonProps: {
        label: 'Yes, Proceed',
        onClick: () => {
          if (selected.length <= 10) {
            const variables = selected.map(creative => creative.id as string);
            creativeService
              .duplicateCreatives({ creativeIds: variables })
              .then(() => {
                getAllCreatives();
                resetRowSelection();
              })
              .catch(err => {
                logger.error(err);
              });
          } else {
            showAlert({ title: `Can't select more than 10 creatives`, variant: 'warning' });
          }
        },
      },
      rejectButtonProps: {
        label: 'Cancel',
      },
    });
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    getCommonFilterConfigs(['adType', 'status']),
    filters,
    selectedDate,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, [
    () => setSelectedDate({ startDate: null, endDate: null }),
    () => setDateFilterKey(prev => prev + 1),
  ]);

  const columns = getCreativesColumns({
    onDetailsClick,
    onDuplicateClick: creative => onDuplicateClick(creative, getAllCreatives),
    onStatusClick: creative => onStatusClick(creative, getAllCreatives),
    onSuspendClick: creative => onSuspendClick(creative, getAllCreatives),
    hasFullAccess,
    isAdvertiser,
  });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            key={`search-${router.asPath}`}
            initialValue={getRegularQuery('search')}
            onSearch={search => updateRegularQuery({ search })}
            placeholder="Search for Creatives"
          />
          <PriorityFilters
            key={`adType-${router.asPath}`}
            mode="multiple"
            options={AD_TYPE_OPTIONS}
            placeholder="Ad Types"
            fallback="All Ad Types"
            initialValue={getFilterQuery('adType', 'multiple')}
            onChange={selected => updateFilterQuery('adType', selected)}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            mode="single"
            options={STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW.filter(item => item.value !== 'all')}
            placeholder="Status"
            fallback="All Status"
            initialValue={getFilterQuery('status')}
            onChange={selected => updateFilterQuery('status', selected)}
          />
        </div>

        <div className={styles.tools_container}>
          <DateRangeFilter key={`date-${dateFilterKey}`} onDateChange={setSelectedDate} withoutUTCConversion />
          <ColumnToggle
            enableColumnHiding={enableColumnHiding}
            columns={columns}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
        </div>
      </div>
      <DataTable
        loading={isLoading || isValidating}
        data={(data?.content as Array<Creative>) ?? []}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        enableRowSelection={row =>
          ![StatusType.Inactive, StatusType.Completed, StatusType.Pending].includes(row.original.status as StatusType)
        }
        renderActionButton={(selected, rowInstance) => {
          if (selected.length > 0) {
            const { resetRowSelection } = rowInstance;
            const isAllowed = selected.every(item => isCampaignActionAllowed(item, isAdvertiser));
            if (!isAllowed) {
              return <Typography>No Action Available</Typography>;
            }
            return (
              <div className={styles.table_actions}>
                <Button
                  label="Disable Creative(s)"
                  variant="danger"
                  size="small"
                  onClick={() => handleMultipleSuspendClick({ selected, resetRowSelection })}
                />
                <Button
                  label="Duplicate Creative(s)"
                  variant="active"
                  style={{ color: carterColors['brand-700'] }}
                  size="small"
                  onClick={() => handleMultipleDuplicateClick({ selected, resetRowSelection })}
                />
              </div>
            );
          }
        }}
        columns={columns}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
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

export default CreativesList;
