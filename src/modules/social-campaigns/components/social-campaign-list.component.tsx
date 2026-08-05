import { useMemo, useState, useEffect } from 'react';
import useSWR from 'swr';
import { SeatResponse, SectionType, UnifiedCampaign } from 'types';
import { PriorityFilters, SearchInput, ColumnToggle, Typography, DataTable } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { SelectList } from '@/types/common';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import { showAlert, showDialog } from '@/redux/actions';
import logger from '@/common/logger';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager, getCommonFilterConfigs } from '@/common/helpers/filter-helper';
import { SOCIAL_CAMPAIGN_STATUS } from '@/common/picker-options';
import AdvertiserDropdown from '@/components/dropdowns/advertiser-dropdown.component';
import ParentCompanyDropdown from '@/components/dropdowns/parent-company-dropdown.component';
import UsersDropdown from '@/components/dropdowns/user-dropdown.component';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import DateRangeFilter from '@/components/date-range-filter/DateRangeFilter.component';
import { DATE_FORMAT } from '@/common/constants';
import { getSortBy } from '@/common/data-table.helper';
import { getSocialCampaignColumns } from '../helpers/social-campaign-columns.helper';
import {
  getSocialStatusFilter,
  useCampaignNavHelper as useSocialCampaignNavHelper,
} from '../helpers/social-campaign-navigation.helper';
import styles from '../styles/social-campaign-list.module.scss';

interface ISocialCampaignList {
  channelCode?: string;
  seats?: SeatResponse[];
}

const SocialCampaignList: React.FC<ISocialCampaignList> = props => {
  const { channelCode, seats = [] } = props;
  const { isAdvertiser, isPublisher } = useUser();
  const router = useRouter();
  const { enableColumnHiding } = useConfigs();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery, updateMultipleFilterQueries } =
    useQueryHelper();
  const { hasFullAccess: hasEditPermission } = useSocialCampaignPermission();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { handleSocialCampaignEdit: onSocialEditClick, handleSocialCampaignStatusUpdate } =
    useSocialCampaignNavHelper();
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);

  // State for parent company filtering
  const [parentValue, setParentValue] = useState<SelectList | null>(null);
  const [advertiserValue, setAdvertiserValue] = useState<Array<SelectList>>([]);
  const [parentFilterKey, setParentFilterKey] = useState(0);

  const [dateFilterKey, setDateFilterKey] = useState(0);
  const [tableResetKey, setTableResetKey] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(router.asPath.split('?')[1] ?? '');
    const filterKeys = Array.from(params.keys()).filter(k => k !== 'tab');
    if (filterKeys.length === 0) {
      setTableResetKey(prev => prev + 1);
      setDateFilterKey(prev => prev + 1);
      setParentFilterKey(prev => prev + 1);
    }
  }, [router.asPath]);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'parent' },
    { key: 'advertiserId' },
    { key: 'ownerId' },
    { key: 'ownerName' },
    { key: 'brandName' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'channelCodesId' },
    { key: 'startDateId' },
    { key: 'endDateId' },
  ] as const);

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllSocialCampaign,
  } = useSWR({ key: 'socialCampaignList', filters, channelCode }, payload => {
    const {
      pageNo,
      pageSize,
      search,
      statusId,
      parent,
      advertiserId,
      ownerId,
      sortType,
      sortBy,
      startDateId: startDate,
      endDateId: endDate,
      channelCodesId: channelCodes,
    } = payload.filters;

    const resolvedChannelCodes = payload.channelCode
      ? [payload.channelCode]
      : channelCodes?.split(',').filter(Boolean) ?? undefined;

    return socialCampaignService.getUnifiedCampaigns(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
        filters: {
          statuses: getSocialStatusFilter(statusId, SOCIAL_CAMPAIGN_STATUS),
          ...(parent && { parentCompanyId: parent }),
          ...(advertiserId?.split(',').length && {
            advertiserIds: advertiserId?.split(',')?.map(item => Number(item)),
          }),
          channelCodes: resolvedChannelCodes,
          search,
          ...(ownerId?.split(',').length && {
            ownerIds: ownerId?.split(',')?.map(item => Number(item)),
          }),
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
      setParentValue({ label: undefined, value: undefined });
    }

    if (Array.isArray(advertiserFilter) && advertiserFilter.length > 0) {
      setAdvertiserValue(advertiserFilter);
    } else {
      setAdvertiserValue([]);
    }
  }, [router.asPath]);

  const onSuspendClick = (campaign: UnifiedCampaign) => {
    showDialog({
      title: 'Mark Campaign Inactive ?',
      variant: 'danger',
      description: (
        <Typography>
          Marking <strong>{campaign.name}</strong> as inactive will stop all Ads and Creatives under it and move the
          campaign to <strong>Archived</strong>. Once marked as Inactive, it cannot be resumed or reactivated
        </Typography>
      ),
      confirmButtonProps: {
        label: 'Yes',
        onClick: () => {
          socialCampaignService
            .archiveUnifiedCampaign({
              id: campaign.id as string,
            })
            .then(response => {
              if (response?.data?.archiveUnifiedCampaign) {
                showAlert({ title: 'Unified Campaign Archived Successfully', variant: 'success' });
                getAllSocialCampaign();
              }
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

  const onStatusClick = (campaign: UnifiedCampaign) => {
    handleSocialCampaignStatusUpdate(campaign, () => getAllSocialCampaign());
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      ...getCommonFilterConfigs(['parent', 'advertiser', 'user']),
      { key: 'status', mode: 'multiple' },
      { key: 'owner', mode: 'single' },
      ...(!channelCode ? [{ key: 'channelCodes', mode: 'multiple' as const }] : []),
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

  const columns = getSocialCampaignColumns({
    isAdvertiser,
    hasEditPermission,
    onSocialEditClick,
    onSuspendClick,
    onStatusClick,
    channelCode,
  });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            placeholder="Search for Unified Campaigns"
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
            initialValue={
              advertiserValue.length > 0 && !parentValue ? advertiserValue : getFilterQuery('advertiser', 'multiple')
            }
            hideLiveIndicator
            parentCompanyId={parentValue?.value}
            onChange={value => updateFilterQuery('advertiser', value)}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            mode="multiple"
            placeholder="Status"
            fallback="All"
            initialValue={getFilterQuery('status', 'multiple')}
            options={SOCIAL_CAMPAIGN_STATUS}
            onChange={value => updateFilterQuery('status', value)}
          />
          {!channelCode && seats.length > 0 && (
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

export default SocialCampaignList;
