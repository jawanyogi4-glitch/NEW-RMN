import { useRouter } from 'next/router';
import { PriorityFilters } from 'shyftlabs-dsl';
import {
  Button,
  SearchField,
  Table,
  TableColumnVisibility,
  Typography,
  type TableRef,
} from 'carter-dsl';
import { Campaign, SectionType, StatusType, UserType } from 'types';
import { useMemo, useRef, useState } from 'react';
import { Moment } from 'moment';
import useSWR from 'swr';
import useUser from '@/contexts/user-data/user-data.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager, getCommonFilterConfigs } from '@/common/helpers/filter-helper';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import AdvertiserDropdown from '@/components/dropdowns/advertiser-dropdown.component';
import ParentCompanyDropdown from '@/components/dropdowns/parent-company-dropdown.component';
import UsersDropdown from '@/components/dropdowns/user-dropdown.component';
import { SelectList } from '@/types/common';
import ROUTES from '@/common/routes';
import CampaignService from '@/services/campaign/campaign.service';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { DATE_FORMAT } from '@/common/constants';
import styles from '../styles/archive-campaign-list.module.scss';
import { getArchivedCampaignColumns } from '../helpers/campaign-columns.helper';
import DateRangeFilter from '../../../components/date-range-filter/DateRangeFilter.component';
import DuplicateCampaign from '../submodule/duplicate-campaign/container/duplicate-campaign.container';

const ArchiveCampaignList = () => {
  const router = useRouter();
  const { isAdvertiser, isPublisher } = useUser();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery, updateMultipleFilterQueries } =
    useQueryHelper();
  const { hasFullAccess: hasEditPermission } = useCampaignPermission();
  const tableRef = useRef<TableRef<Campaign>>(null);
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });
  const [dateFilterKey, setDateFilterKey] = useState(0);
  const [parentFilterKey, setParentFilterKey] = useState(0);
  const [advertiserFilterKey, setAdvertiserFilterKey] = useState(0);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [parentValue, setParentValue] = useState<SelectList | null>(null);
  const [advertiserValue, setAdvertiserValue] = useState<Array<SelectList>>([]);
  const campaignService = useMemo(() => new CampaignService(), []);
  const { enableColumnHiding } = useConfigs();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId', defaultValue: 'all' },
    { key: 'parentId' },
    { key: 'advertiserId' },
    { key: 'userId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const selectedCampaign = useRef<Campaign>();
  const [isDuplicateDialogVisible, setIsDuplicateDialogVisible] = useState<boolean>(false);

  const onDuplicateClick = (campaign: any) => {
    selectedCampaign.current = campaign;
    setIsDuplicateDialogVisible(true);
  };

  const handleDuplicateDialogClose = () => {
    selectedCampaign.current = undefined;
    setIsDuplicateDialogVisible(false);
  };

  const handleDuplicateComplete = (duplicateCampaignId: string) => {
    handleDuplicateDialogClose();
    router.push(`${ROUTES.CAMPAIGN.BASE}/${duplicateCampaignId}`);
  };

  const { data, isLoading, isValidating } = useSWR({ key: 'archiveList', filters, selectedDate }, payload => {
    const { pageNo, pageSize, statusId: status, advertiserId, search, sortType, sortBy, userId } = payload.filters;
    const isRoleFilter = [UserType.Advertiser, UserType.Publisher].includes(userId as any);
    const startDateFilter = selectedDate.startDate
      ? selectedDate.startDate.clone().startOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
      : undefined;
    const endDateFilter = selectedDate.endDate
      ? selectedDate.endDate.clone().endOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
      : undefined;
    return campaignService.getAllCampaign(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: `${sortType}${sortBy}`,
        filters: {
          statuses:
            status && [StatusType.Inactive, StatusType.Completed].includes(status as any)
              ? [status]
              : [StatusType.Inactive, StatusType.Completed],
          ...(advertiserId?.split(',').length && {
            advertiserIds: advertiserId?.split(',')?.map(item => Number(item)),
          }),
          search,
          ...(isRoleFilter ? { ownerUserType: userId } : { userId }),
          startDateFilter,
          endDateFilter,
        },
      },
      { silent: true },
    );
  });

  const filterManager = createFilterManager(
    getFilterQuery,
    getCommonFilterConfigs(['parent', 'advertiser', 'status', 'user']),
    filters,
    selectedDate,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, [
    () => setSelectedDate({ startDate: null, endDate: null }),
    () => setDateFilterKey(prev => prev + 1),
    () => setParentFilterKey(prev => prev + 1),
    () => setAdvertiserFilterKey(prev => prev + 1),
    () => setParentValue(null),
    () => setAdvertiserValue([]),
  ]);

  const columns = getArchivedCampaignColumns({
    onDuplicateClick,
    hasEditPermission,
    isAdvertiser,
  });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.search_row}>
          <div className={styles.search_field_wrap}>
            <SearchField
              key="search-archived-campaigns"
              placeholder="Search archived campaigns"
              defaultValue={filters.search}
              debounceMs={1000}
              onChange={e => updateRegularQuery({ search: e.target.value.trim() })}
            />
          </div>

          <div className={styles.actions_container}>
            <DateRangeFilter key={`date-${dateFilterKey}`} onDateChange={setSelectedDate} withoutUTCConversion />
            {enableColumnHiding && (
              <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
            )}
            <button
              type="button"
              onClick={() => setIsFilterOpen((prev) => !prev)}
              aria-label="Toggle Filters"
              title="Toggle Filters"
              className={`${styles.filter_button} ${
                isFilterOpen || filterManager.hasAnySelections() ? styles.active : ''
              }`}
            >
              <svg width="15" height="17" viewBox="0 0 24 24" fill="none" stroke="#1A2C8F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="21" x2="4" y2="14"></line>
                <line x1="4" y1="10" x2="4" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12" y2="3"></line>
                <line x1="20" y1="21" x2="20" y2="16"></line>
                <line x1="20" y1="12" x2="20" y2="3"></line>
                <line x1="1" y1="14" x2="7" y2="14"></line>
                <line x1="9" y1="8" x2="15" y2="8"></line>
                <line x1="17" y1="16" x2="23" y2="16"></line>
              </svg>
            </button>
            {filterManager.hasAnySelections() && (
              <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
            )}
          </div>
        </div>

        {(isFilterOpen || filterManager.hasAnySelections()) && (
          <div className={styles.secondary_filters}>
            {isPublisher && (
              <ParentCompanyDropdown
                key={`parent-${parentFilterKey}`}
                mode="single"
                initialValue={parentValue || undefined}
                onChange={(value: any, advertiserMappings: any) => {
                  setParentValue(value);
                  setAdvertiserValue(advertiserMappings);
                  updateMultipleFilterQueries([
                    { key: 'parent', value: value ? [value] : [] },
                    { key: 'advertiser', value: advertiserMappings },
                  ]);
                }}
                testId="parent-filter-dropdown"
              />
            )}
            <AdvertiserDropdown
              key={`advertiser-${parentValue?.value || 'none'}-${advertiserFilterKey}`}
              mode="multiple"
              initialValue={advertiserValue.length > 0 ? advertiserValue : getFilterQuery('advertiser', 'multiple') ?? []}
              parentCompanyId={parentValue?.value}
              onChange={value => {
                setAdvertiserValue(value);
                updateFilterQuery('advertiser', value);
              }}
              testId="campaign-advertiser-filter-dropdown"
            />
            <PriorityFilters
              key={`status-${router.asPath}`}
              mode="single"
              placeholder="Status"
              fallback="All"
              initialValue={getFilterQuery('status')}
              options={[
                { label: 'Inactive', value: StatusType.Inactive },
                { label: 'Completed', value: StatusType.Completed },
              ]}
              onChange={value => updateFilterQuery('status', value)}
            />
            <UsersDropdown
              key={`user-${router.asPath}`}
              dropdownOptions={{
                mode: 'single',
                initialValue: getFilterQuery('user'),
                onChange: value => updateFilterQuery('user', value),
              }}
              baseList={
                isAdvertiser
                  ? []
                  : [
                      { label: 'All Publishers', value: UserType.Publisher },
                      { label: 'All Advertisers', value: UserType.Advertiser },
                    ]
              }
              filters={{
                section: SectionType.Campaign,
              }}
            />
          </div>
        )}
      </div>
      <Table
        ref={tableRef}
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.content as Campaign[]) ?? []}
        enableRowSelection
        fixedColumns={{ left: 1, right: 1 }}
        tableTitle={({ totalCount }) => (
          <Typography>{`Found: ${totalCount || '--'}`}</Typography>
        )}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: [{ id: filters.sortBy ?? 'status', desc: filters.sortType === '-' }],
        }}
        onPaginationChange={(next) => {
          updateRegularQuery(
            {
              pageNo: next.pageNo,
              pageSize: next.pageSize,
              sortBy: next.sort?.[0]?.id,
              sortType: next.sort?.[0]?.desc ? '-' : '+',
            },
            { resetPage: false },
          );
        }}
      />
      <DuplicateCampaign
        isVisible={isDuplicateDialogVisible}
        campaign={selectedCampaign.current}
        handleDialogClose={handleDuplicateDialogClose}
        handleDuplicateComplete={handleDuplicateComplete}
      />
    </div>
  );
};

export default ArchiveCampaignList;
