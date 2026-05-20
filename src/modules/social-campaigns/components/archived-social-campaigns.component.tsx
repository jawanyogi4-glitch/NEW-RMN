import { ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { SeatResponse, SectionType, UnifiedCampaign, UserType } from 'types';
import { useMemo, useState, useEffect } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import useUser from '@/contexts/user-data/user-data.hook';
import { SelectList } from '@/types/common';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager, getCommonFilterConfigs } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import AdvertiserDropdown from '@/components/dropdowns/advertiser-dropdown.component';
import ParentCompanyDropdown from '@/components/dropdowns/parent-company-dropdown.component';
import UsersDropdown from '@/components/dropdowns/user-dropdown.component';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { CAMPAIGN_ARCHIVED_STATUS } from '@/common/picker-options';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import DateRangeFilter from '@/components/date-range-filter/DateRangeFilter.component';
import { DATE_FORMAT } from '@/common/constants';
import { getSortBy } from '@/common/data-table.helper';
import styles from '../styles/social-archive-campaign-list.module.scss';
import { getArchivedSocialCampaignColumns } from '../helpers/social-campaign-columns.helper';
import { getSocialStatusFilter } from '../helpers/social-campaign-navigation.helper';

const ArchiveCampaignList = ({ seats = [] }: { seats?: SeatResponse[] }) => {
  const router = useRouter();
  const { isPublisher } = useUser();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery, updateMultipleFilterQueries } =
    useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const campaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { enableColumnHiding } = useConfigs();

  // State for parent company filtering
  const [parentValue, setParentValue] = useState<SelectList | null>(null);
  const [advertiserValue, setAdvertiserValue] = useState<Array<SelectList>>([]);
  const [parentFilterKey, setParentFilterKey] = useState(0);

  const [dateFilterKey, setDateFilterKey] = useState(0);
  const [tableResetKey, setTableResetKey] = useState(0);

  useEffect(() => {
    if (!router.asPath.includes('?')) {
      setTableResetKey(prev => prev + 1);
    }
  }, [router.asPath]);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'parent' },
    { key: 'advertiserId' },
    { key: 'userId' },
    { key: 'ownerId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'startDateId' },
    { key: 'endDateId' },
    { key: 'channelCodesId' },
  ] as const);

  const { data, isLoading, isValidating } = useSWR({ key: 'archiveList', filters }, payload => {
    const {
      pageNo,
      pageSize,
      statusId: statusId,
      parent,
      advertiserId,
      ownerId,
      search,
      sortType,
      sortBy,
      userId,
      startDateId: startDate,
      endDateId: endDate,
      channelCodesId: channelCodes,
    } = payload.filters;
    const isRoleFilter = [UserType.Advertiser, UserType.Publisher].includes(userId as any);
    const resolvedChannelCodes = channelCodes?.split(',').filter(Boolean) ?? undefined;
    return campaignService.getUnifiedCampaigns(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
        filters: {
          statuses: getSocialStatusFilter(statusId, CAMPAIGN_ARCHIVED_STATUS),
          ...(parent && { parentCompanyId: parent }),
          ...(advertiserId?.split(',').length && {
            advertiserIds: advertiserId?.split(',')?.map(item => Number(item)),
          }),
          ...(ownerId?.split(',').length && {
            ownerIds: ownerId?.split(',')?.map(item => Number(item)),
          }),
          channelCodes: resolvedChannelCodes,
          search,
          ...(isRoleFilter ? { ownerUserType: userId } : { userId }),
          startDate,
          endDate,
        },
      },
      { silent: true },
    );
  });

  // Sync dropdown values with URL query parameters
  useEffect(() => {
    const parentFilter = getFilterQuery('parent');
    const advertiserFilter = getFilterQuery('advertiser', 'multiple');

    if (parentFilter && !Array.isArray(parentFilter) && parentFilter.value && parentFilter.label) {
      setParentValue(parentFilter);
    } else {
      setParentValue(null);
    }

    if (Array.isArray(advertiserFilter) && advertiserFilter.length > 0) {
      setAdvertiserValue(advertiserFilter);
    } else {
      setAdvertiserValue([]);
    }
  }, [router.asPath]);

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      ...getCommonFilterConfigs(['parent', 'advertiser', 'user']),
      {
        key: 'status',
        mode: 'single',
        customChecker: value =>
          !!value &&
          !Array.isArray(value) &&
          !!value.value &&
          value.value !== 'all',
      },
      { key: 'owner', mode: 'single' },
      { key: 'channelCodes', mode: 'multiple' },
      { key: 'startDate', mode: 'single' },
      { key: 'endDate', mode: 'single' },
    ],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, [
    () => setParentFilterKey(prev => prev + 1),
    () => setParentValue(null),
    () => setAdvertiserValue([]),
    () => {
      setDateFilterKey(prev => prev + 1);
    },
  ]);

  const columns = getArchivedSocialCampaignColumns();

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            placeholder="Search for Archived Offsite Campaigns"
            initialValue={filters.search}
            onSearch={search => updateRegularQuery({ search })}
          />
          {isPublisher && (
            <ParentCompanyDropdown
              key={`parent-${parentFilterKey}`}
              mode="single"
              initialValue={parentValue || undefined}
              onChange={(value: any, advertiserMappings: any) => {
                setParentValue(value);
                setAdvertiserValue(advertiserMappings);
                updateMultipleFilterQueries([
                  { key: 'parent', value: value ? [value] : undefined },
                  { key: 'advertiser', value: advertiserMappings || undefined },
                ]);
              }}
              testId="social-campaign-parent-filter-dropdown"
            />
          )}
          <AdvertiserDropdown
            key={`advertiser-${parentValue?.value || 'none'}-${router.asPath}`}
            mode="multiple"
            hideLiveIndicator
            initialValue={advertiserValue.length > 0 ? advertiserValue : getFilterQuery('advertiser', 'multiple')}
            parentCompanyId={parentValue?.value}
            onChange={value => updateFilterQuery('advertiser', value)}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            mode="single"
            placeholder="Status"
            fallback="All"
            initialValue={getFilterQuery('status')}
            options={CAMPAIGN_ARCHIVED_STATUS}
            onChange={value => updateFilterQuery('status', value)}
          />
          {seats.length > 0 && (
            <PriorityFilters
              key={`channelCodes-${router.asPath}`}
              mode="multiple"
              placeholder="Channels"
              fallback="All"
              initialValue={getFilterQuery('channelCodes', 'multiple')}
              options={seats.map(seat => ({ label: seat.channelName ?? '', value: seat.channelCode ?? '' }))}
              onChange={value => updateFilterQuery('channelCodes', value)}
            />
          )}
          <UsersDropdown
            key={`owner-${router.asPath}`}
            dropdownOptions={{
              mode: 'single',
              initialValue: getFilterQuery('owner'),
              onChange: selected => updateFilterQuery('owner', selected),
            }}
            filters={{
              section: SectionType.Campaign,
            }}
          />
        </div>
        <div className={styles.actions_container}>
          <DateRangeFilter
            key={`dateFilter-${dateFilterKey}`}
            withoutUTCConversion
            onDateChange={value => {
              const startDate = value.startDate?.format(DATE_FORMAT.RFC3339);
              const endDate = value.endDate?.format(DATE_FORMAT.RFC3339);
              updateMultipleFilterQueries([
                {
                  key: 'startDate',
                  value: { label: 'startDate', value: startDate ?? '' },
                },
                {
                  key: 'endDate',
                  value: { label: 'endDate', value: endDate ?? '' },
                },
              ]);
            }}
          />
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
        key={tableResetKey}
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.content as UnifiedCampaign[]) ?? []}
        fixedColumns={{ left: 1, right: 1 }}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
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

export default ArchiveCampaignList;
