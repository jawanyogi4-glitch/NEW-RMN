import { Button, ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { useMemo, useRef, useState } from 'react';
import { AdItem, Campaign, StatusType } from 'types';
import { Moment } from 'moment';
import useSWR, { KeyedMutator } from 'swr';
import { useRouter } from 'next/router';
import { getStatusWithLiveFilter, useAdItemHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import { getLinkedAdItemColumns } from '@/modules/campaign-details/helper/linked-ad-items.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import AdItemService from '@/services/ad-item/ad-item.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import {
  AD_PRIORITY_FILTER_OPTIONS,
  AD_TYPE_OPTIONS,
  GOAL_OPTIONS,
  STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW,
} from '@/common/picker-options';
import { DATE_FORMAT } from '@/common/constants';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { showDialog } from '@/redux/actions';
import logger from '@/common/logger';
import { DataTableActions } from '@/types/common';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import DuplicateAdItem from '@/modules/campaigns/submodule/duplicate-ad-item/container/duplicate-ad-item.container';
import ROUTES from '@/common/routes';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import SharedWalletDropdown from '@/components/dropdowns/shared-wallet-dropdown.component';
import styles from '../../../styles/components/tabs/linked-ad-items.module.scss';
import DateRangeFilter from '../../../../../components/date-range-filter/DateRangeFilter.component';

interface LinkedAdItemInterface {
  campaign?: Campaign;
  getCampaignDetails?: KeyedMutator<Campaign>;
}

const LinkedAdItems: React.FC<LinkedAdItemInterface> = props => {
  const { campaign, getCampaignDetails } = props;
  const router = useRouter();
  const { isPublisher } = useUser();
  const { enableColumnHiding } = useConfigs();
  const { enableSharedWalletAtCampaignLevel } = useFeatureFlag();
  const { hasFullAccess } = useCampaignPermission();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();
  const { handleAdItemEdit, onStatusClick, onSuspendClick, onViewClick } = useAdItemHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const adItemService = useMemo(() => new AdItemService(), []);
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });
  const [dateFilterKey, setDateFilterKey] = useState(0);

  const GOAL_PICKER_OPTIONS = [GOAL_OPTIONS.CPC, GOAL_OPTIONS.CPM, GOAL_OPTIONS.FLAT_RATE];

  const selectedAdItem = useRef<AdItem>();
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'priorityId' },
    { key: 'adTypeId' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'updatedAt' },
    { key: 'sharedWalletId' },
    { key: 'goalTypeId' },
  ] as const);

  const {
    isLoading,
    isValidating,
    data,
    mutate: getAllAdItem,
  } = useSWR(
    {
      key: 'linkedAdItem',
      filters,
      campaignId: campaign?.id,
      updatedAt: campaign?.updatedAt,
      status: campaign?.status,
      selectedDate,
    },
    payload => {
      const {
        pageNo,
        pageSize,
        statusId: status,
        search,
        priorityId: priority,
        sortType,
        sortBy,
        adTypeId: adType,
        goalTypeId: goalType,
        sharedWalletId,
      } = payload.filters;
      const startDateFilter = selectedDate.startDate
        ? selectedDate.startDate.clone().startOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
        : undefined;
      const endDateFilter = selectedDate.endDate
        ? selectedDate.endDate.clone().endOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
        : undefined;
      return payload.campaignId
        ? adItemService.getAdItems(
            {
              page: Number(pageNo),
              pageSize: Number(pageSize),
              sort: `${sortType}${sortBy}`,
              filters: {
                ...getStatusWithLiveFilter(status as any),
                adType,
                search,
                campaignIds: [payload.campaignId as string],
                ...(priority?.split(',').length && {
                  priorities: priority.split(',').map(item => Number(item)),
                }),
                sharedWalletId,
                startDateFilter,
                endDateFilter,
                goalType,
              },
            },
            { silent: true },
          )
        : undefined;
    },
  );

  const handleRefreshAll = () => {
    getAllAdItem();
    getCampaignDetails?.();
  };

  const handleAdItemDuplicate = (adItem: AdItem) => {
    setIsDrawerVisible(true);
    selectedAdItem.current = adItem;
  };

  const handleDialogClose = () => {
    setIsDrawerVisible(false);
    selectedAdItem.current = undefined;
  };

  const handleDialogApply = (adItemId?: string) => {
    handleDialogClose();
    if (adItemId) {
      router.push(`${ROUTES.AD_ITEM.BASE}/${adItemId}`);
    } else {
      getAllAdItem();
    }
  };

  const handleMultipleSuspendClick = ({ selected, resetRowSelection }: DataTableActions<AdItem>) => {
    showDialog({
      title: 'Disable Ad Items(s) ?',
      variant: 'danger',
      description: `This action will suspend ${selected.length ?? 0} Ad Item(s).`,
      confirmButtonProps: {
        label: 'Yes, Suspend',
        onClick: () => {
          const variables = selected.map(adItem => ({ id: adItem.id as string, status: StatusType.Inactive }));
          adItemService
            .updateMultipleAdItemStatus(variables)
            .then(() => {
              getAllAdItem();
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

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'priority', mode: 'multiple' },
      { key: 'status', mode: 'single' },
      { key: 'adType', mode: 'single' },
      { key: 'goalType', mode: 'single' },
      { key: 'sharedWallet', mode: 'single' },
    ],
    filters,
    selectedDate,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(
    [], // no parameters to preserve
    {
      pageNo: 1,
      pageSize: 10,
      sortType: '+',
      sortBy: 'updatedAt',
    },
    [() => setSelectedDate({ startDate: null, endDate: null }), () => setDateFilterKey(prev => prev + 1)],
  );

  const columns = getLinkedAdItemColumns({
    onEditClick: handleAdItemEdit,
    onDuplicateClick: adItem => handleAdItemDuplicate(adItem),
    onStatusClick: adItem => onStatusClick(adItem, handleRefreshAll),
    onSuspendClick: adItem => onSuspendClick(adItem, handleRefreshAll),
    onViewClick,
    hasEditAccess: hasFullAccess,
    isPublisher,
    isSharedWalletEnabled: enableSharedWalletAtCampaignLevel,
  });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            key="search-linked-ad-items"
            placeholder="Search for Ad items"
            initialValue={filters.search}
            onSearch={search => updateRegularQuery({ search })}
          />
          {enableSharedWalletAtCampaignLevel && (
            <SharedWalletDropdown
              mode="single"
              campaignId={campaign?.id as string}
              initialValue={getFilterQuery('sharedWallet', 'single')}
              onChange={value => updateFilterQuery('sharedWallet', value)}
            />
          )}
          <PriorityFilters
            key={`priority-${router.asPath}`}
            mode="multiple"
            placeholder="Priority"
            options={AD_PRIORITY_FILTER_OPTIONS}
            initialValue={getFilterQuery('priority', 'multiple')}
            onChange={value => updateFilterQuery('priority', value)}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            mode="single"
            placeholder="Status"
            initialValue={getFilterQuery('status')}
            options={STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW}
            onChange={value => updateFilterQuery('status', value)}
          />
          <PriorityFilters
            key={`adType-${router.asPath}`}
            mode="single"
            placeholder="Type"
            initialValue={getFilterQuery('adType')}
            options={AD_TYPE_OPTIONS}
            isOptionEqualToValue={(opt, value) => opt.value === value?.value}
            onChange={value => updateFilterQuery('adType', value)}
          />
          <PriorityFilters
            key={`goalType-${router.asPath}`}
            mode="single"
            placeholder="Bidding Strategy"
            initialValue={getFilterQuery('goalType')}
            options={GOAL_PICKER_OPTIONS}
            isOptionEqualToValue={(opt, value) => opt.value === value?.value}
            onChange={value => updateFilterQuery('goalType', value)}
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
        columns={columns}
        data={(data?.data?.adItems.content as AdItem[]) ?? []}
        loading={isLoading || isValidating}
        fixedColumns={{ left: 1, right: 1 }}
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
          totalCount: Number(data?.data?.adItems?.totalCount),
          sort: [{ id: filters.sortBy ?? 'status', desc: filters.sortType === '-' }],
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
                label="Disable Ad Item(s)"
                variant="danger"
                size="small"
                onClick={() => handleMultipleSuspendClick({ selected, resetRowSelection })}
              />
            );
          }
        }}
      />
      <DuplicateAdItem
        isVisible={isDrawerVisible}
        adItem={selectedAdItem.current}
        handleDialogClose={handleDialogClose}
        handleDialogApply={handleDialogApply}
      />
    </div>
  );
};

export default LinkedAdItems;
