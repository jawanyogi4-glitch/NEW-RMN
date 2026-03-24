import { Button, ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import useSWR, { KeyedMutator } from 'swr';
import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Moment } from 'moment';
import { Campaign, Creative, StatusType } from 'types';
import { AD_TYPE_OPTIONS, STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW } from '@/common/picker-options';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import { getLinkedCreativesColumns } from '@/modules/campaign-details/helper/linked-creatives.helper';
import CreativeService from '@/services/creative/creative.service';
import { getStatusWithLiveFilter, useCreativeHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import { showDialog } from '@/redux/actions';
import { DataTableActions } from '@/types/common';
import logger from '@/common/logger';
import useUser from '@/contexts/user-data/user-data.hook';
import { Drawer } from '@/lib/material-ui';
import CreativeDetailsDrawer from '@/modules/creatives/container/creative-details-drawer.container';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { DATE_FORMAT } from '@/common/constants';
import styles from '../../../styles/components/tabs/linked-creatives.module.scss';
import DateRangeFilter from '../../../../../components/date-range-filter/DateRangeFilter.component';

interface LinkedCreativeInterface {
  campaign?: Campaign;
  getCampaignDetails?: KeyedMutator<Campaign>;
}

const LinkedCreatives: React.FC<LinkedCreativeInterface> = props => {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });
  const [dateFilterKey, setDateFilterKey] = useState(0);

  const { campaign, getCampaignDetails } = props;
  const { hasFullAccess } = useCampaignPermission();
  const { isAdvertiser } = useUser();
  const { enableColumnHiding } = useConfigs();
  const selectedCreative = useRef<string>();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();
  const { handleCreativeEdit, onDuplicateClick, onSuspendClick, onStatusClick, onViewClick } = useCreativeHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const creativeService = useMemo(() => new CreativeService(), []);
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'sizeTypeId' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'updatedAt' },
  ] as const);

  const {
    isLoading,
    isValidating,
    data,
    mutate: getAllCreatives,
  } = useSWR(
    {
      key: 'linkedCreativeData',
      filters,
      campaignId: campaign?.id,
      updatedAt: campaign?.updatedAt,
      status: campaign?.status,
      selectedDate,
    },
    payload => {
      const { pageNo, pageSize, statusId: status, search, sizeTypeId: sizeType, sortType, sortBy } = payload.filters;
      if (payload.campaignId) {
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
              ...getStatusWithLiveFilter(status as any),
              search,
              ...(!!payload.campaignId && { campaignIds: [payload.campaignId] }),
              ...(sizeType?.split(',') && {
                sizeTypes: sizeType?.split(','),
              }),
              startDateFilter,
              endDateFilter,
            },
          },
          { silent: true },
        );
      }
      return undefined;
    },
  );

  const handleRefreshAll = () => {
    getAllCreatives();
    getCampaignDetails?.();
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

  const onViewDetailsClick = (row: Creative) => {
    selectedCreative.current = row.id as string;
    setIsDrawerVisible(true);
  };

  const handleDrawerClose = () => {
    selectedCreative.current = undefined;
    setIsDrawerVisible(false);
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'sizeType', mode: 'multiple' },
      { key: 'status', mode: 'single' },
    ],
    filters,
    selectedDate,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, [
    () => setSelectedDate({ startDate: null, endDate: null }),
    () => setDateFilterKey(prev => prev + 1),
  ]);

  const columns = getLinkedCreativesColumns({
    onEditClick: creative => handleCreativeEdit(creative, campaign?.id as string),
    onDuplicateClick: creative => onDuplicateClick(creative, handleRefreshAll),
    onStatusClick: creative => onStatusClick(creative, handleRefreshAll),
    onSuspendClick: creative => onSuspendClick(creative, handleRefreshAll),
    onViewClick: creative => onViewClick(creative, campaign?.id as string),
    onViewDetailsClick,
    hasEditAccess: hasFullAccess,
    isAdvertiser,
  });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            key={`search-${router.asPath}`}
            placeholder="Search for Creatives"
            onSearch={search => updateRegularQuery({ search })}
          />
          <PriorityFilters
            key={`sizeType-${router.asPath}`}
            mode="multiple"
            placeholder="Ad Types"
            initialValue={getFilterQuery('sizeType', 'multiple')}
            options={AD_TYPE_OPTIONS}
            onChange={value => updateFilterQuery('sizeType', value)}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            mode="single"
            placeholder="Status"
            initialValue={getFilterQuery('status')}
            options={STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW}
            onChange={value => updateFilterQuery('status', value)}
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
        columns={columns}
        data={(data?.content as Creative[]) ?? []}
        enableRowSelection={row =>
          !!hasFullAccess &&
          ![StatusType.Inactive, StatusType.Completed, StatusType.Pending].includes(
            row.original.status as StatusType,
          ) &&
          !(row.original.status === StatusType.Active && row.original.underReview)
        }
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: [{ id: filters.sortBy ?? 'updatedAt', desc: filters.sortType === '-' }],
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
              <Button
                label="Disable Creative(s)"
                variant="danger"
                size="small"
                onClick={() => handleMultipleSuspendClick({ selected, resetRowSelection })}
              />
            );
          }
        }}
      />
      <Drawer anchor="right" onClose={handleDrawerClose} open={isDrawerVisible}>
        <CreativeDetailsDrawer
          creativeId={selectedCreative.current as string}
          campaignId={campaign?.id as string}
          handleCloseDrawer={handleDrawerClose}
        />
      </Drawer>
    </div>
  );
};

export default LinkedCreatives;
