import { Button, carterColors, ColumnToggle, DataTable, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import { useMemo, useState } from 'react';
import { AdItem, Creative } from 'types';
import useSWR from 'swr';
import { AD_TYPE_OPTIONS, STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW } from '@/common/picker-options';
import DateRangeFilter from '@/components/date-range-filter/DateRangeFilter.component';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { getStatusWithLiveFilter, useCreativeHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import CreativeService from '@/services/creative/creative.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import { DateTimeType } from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import { getSortBy } from '@/common/data-table.helper';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { useAdItemDetailsView } from '../../context/ad-item-details-view.context';
import { getCreativeColumnsForAdItemDetails } from '../../helper/ad-item-creatives.helper';
import useBidMultiplierCreativesList from '../../helper/bid-multiplier/use-bid-multiplier-creatives-list.helper';
import BidMultiplierDialog from '../bid-multiplier-dialog/bid-multiplier-dialog';
import styles from './ad-item-creatives.module.scss';

interface IAdItemCreativesProps {
  refetchAdItemDetailsWithScenarios: () => void;
}

const AdItemCreatives: React.FC<IAdItemCreativesProps> = ({ refetchAdItemDetailsWithScenarios }) => {
  const creativeService = useMemo(() => new CreativeService(), []);
  const { isAdvertiser } = useUser();
  const { enableBidMultiplier } = useFeatureFlag();
  const { getQueriesForAPI, updateRegularQuery, getRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();
  const { hasFullAccess } = useCampaignPermission();
  const { adItem, showCreativeDetails } = useAdItemDetailsView();
  const { handleCreativeEdit, onDuplicateClick, onStatusClick, onSuspendClick, onViewClick } = useCreativeHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { enableColumnHiding } = useConfigs();
  const [selectedDate, setSelectedDate] = useState<{
    startDate: DateTimeType | null;
    endDate: DateTimeType | null;
  }>({ startDate: null, endDate: null });

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'adTypeId' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'status' },
  ] as const);

  const {
    isLoading: isFetchingList,
    isValidating: isValidatingList,
    data: creative,
    mutate: getAllCreatives,
  } = useSWR({ key: 'ad-item-list', filters, adItemId: adItem?.id, selectedDate }, payload => {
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
        sort: getSortBy(columns, sortType as string, sortBy as string, 'status'),
        filters: {
          search,
          ...getStatusWithLiveFilter(statusId as any),
          ...(adTypeId && { sizeTypes: adTypeId.split(',') }),
          startDateFilter,
          endDateFilter,
          ...(!!payload.adItemId && { adItemIds: [payload.adItemId] }),
        },
      },
      { silent: true },
    );
  });

  const handleRefreshAll = () => {
    refetchAdItemDetailsWithScenarios();
    getAllCreatives();
  };

  const handleViewDetailsClick = (row: Creative) => {
    showCreativeDetails(row.id as string);
  };

  const creativeList = (creative?.content as Creative[]) ?? [];

  const bidMultiplier = useBidMultiplierCreativesList({
    adItem: adItem as AdItem,
    listData: creativeList,
  });

  const handleBidMultiplierSuccess = () => {
    bidMultiplier.clearSelection();
    handleRefreshAll();
  };

  const handleDateChange = (date: { startDate: DateTimeType | null; endDate: DateTimeType | null }) => {
    setSelectedDate(date);
    bidMultiplier.clearSelection();
  };

  const handleSearchChange = (search: string) => {
    bidMultiplier.clearSelection();
    updateRegularQuery({ search });
  };

  const handleAdTypeChange = (selected: Parameters<typeof updateFilterQuery>[1]) => {
    bidMultiplier.clearSelection();
    updateFilterQuery('adType', selected);
  };

  const handleStatusChange = (selected: Parameters<typeof updateFilterQuery>[1]) => {
    bidMultiplier.clearSelection();
    updateFilterQuery('status', selected);
  };

  const columns = getCreativeColumnsForAdItemDetails({
    onEditClick: creative => handleCreativeEdit(creative, adItem?.campaignId as string),
    onDuplicateClick: creative => onDuplicateClick(creative, handleRefreshAll),
    onStatusClick: creative => onStatusClick(creative, handleRefreshAll),
    onSuspendClick: creative => onSuspendClick(creative, handleRefreshAll),
    onViewClick: creative => onViewClick(creative, adItem?.campaignId as string),
    handleViewDetailsClick,
    hasEditAccess: hasFullAccess,
    isAdvertiser,
    enableBidMultiplier,
  });

  return (
    <div className={styles.container}>
      <Typography variant="h3-semibold" color={carterColors['text-900']}>
        Ad Item Creatives
      </Typography>
      <div className={styles.filters_container}>
        <div className={styles.filter_group}>
          <SearchInput
            placeholder="Search for Creatives"
            initialValue={getRegularQuery('search')}
            onSearch={handleSearchChange}
          />
          <PriorityFilters
            mode="multiple"
            placeholder="Ad Types"
            options={AD_TYPE_OPTIONS}
            initialValue={getFilterQuery('adType', 'multiple')}
            onChange={handleAdTypeChange}
          />
          <PriorityFilters
            mode="single"
            placeholder="Status"
            options={STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW.filter(item => item.value !== 'all')}
            initialValue={getFilterQuery('status')}
            onChange={handleStatusChange}
          />
        </div>
        <div className={styles.filter_group}>
          <DateRangeFilter onDateChange={handleDateChange} withoutUTCConversion />
          {bidMultiplier.isBidMultiplierFeatureVisible && (
            <Button
              label="Bid Multiplier"
              variant="secondary"
              size="small"
              disabled={bidMultiplier.isBidMultiplierButtonDisabled}
              onClick={bidMultiplier.handleBidMultiplierClick}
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
        columns={columns}
        loading={isFetchingList || isValidatingList}
        enableColumnHiding={enableColumnHiding}
        data={creativeList}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        {...(bidMultiplier.isBidMultiplierFeatureVisible && {
          enableRowSelection: bidMultiplier.enableRowSelection,
          renderActionButton: bidMultiplier.renderTableActionButton,
        })}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(creative?.totalCount),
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
      />
      <BidMultiplierDialog
        open={bidMultiplier.isBidMultiplierDialogOpen}
        onClose={bidMultiplier.handleBidMultiplierClose}
        selectedCreatives={bidMultiplier.dialogCreatives}
        goalBid={bidMultiplier.goalBid}
        adItemId={adItem?.id as string}
        onSuccess={handleBidMultiplierSuccess}
      />
    </div>
  );
};

export default AdItemCreatives;
