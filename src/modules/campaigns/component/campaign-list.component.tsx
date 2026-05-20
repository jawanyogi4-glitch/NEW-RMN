import { useMemo, useRef, useState, useEffect } from 'react';
import useSWR from 'swr';
import { Moment } from 'moment';
import { Campaign, SectionType, StatusType, UserType } from 'types';
import { PriorityFilters, SearchInput, ColumnToggle, Typography, DataTable } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import CampaignService from '@/services/campaign/campaign.service';
import ROUTES from '@/common/routes';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import { getStatusWithLiveFilter, useCampaignNavHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import { showDialog } from '@/redux/actions';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import logger from '@/common/logger';
import { useQueryHelper } from '@/common/query-helper.hook';
import { STATUS_OPTIONS_WITH_LIVE } from '@/common/picker-options';
import { createFilterManager, getCommonFilterConfigs } from '@/common/helpers/filter-helper';
import AdvertiserDropdown from '@/components/dropdowns/advertiser-dropdown.component';
import ParentCompanyDropdown from '@/components/dropdowns/parent-company-dropdown.component';
import { SelectList } from '@/types/common';
import UsersDropdown from '@/components/dropdowns/user-dropdown.component';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import { DATE_FORMAT } from '@/common/constants';
import { getCampaignColumns } from '../helpers/campaign-columns.helper';
import styles from '../styles/campaign-list.module.scss';
import DuplicateCampaign from '../submodule/duplicate-campaign/container/duplicate-campaign.container';
import DateRangeFilter from '../../../components/date-range-filter/DateRangeFilter.component';

const CampaignList: React.FC = () => {
  const router = useRouter();
  const { isAdvertiser, isPublisher } = useUser();
  const { enableColumnHiding } = useConfigs();
  const { handleCampaignEdit: onEditClick, handleCampaignStatusUpdate } = useCampaignNavHelper();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateFilterQuery, updateMultipleFilterQueries } =
    useQueryHelper();
  const { hasFullAccess: hasEditPermission } = useCampaignPermission();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });
  const [dateFilterKey, setDateFilterKey] = useState(0);
  const [parentFilterKey, setParentFilterKey] = useState(0);
  const [advertiserFilterKey, setAdvertiserFilterKey] = useState(0);
  const [parentValue, setParentValue] = useState<SelectList | null>(null);
  const [advertiserValue, setAdvertiserValue] = useState<Array<SelectList>>([]);
  const { showAlert } = useAlert();
  const campaignService = useMemo(() => new CampaignService(), []);
  const selectedCampaign = useRef<Campaign>();
  const [isDuplicateDialogVisible, setIsDuplicateDialogVisible] = useState<boolean>(false);

  // Sync dropdown values with URL query parameters
  useEffect(() => {
    const parentFilter = getFilterQuery('parent');
    const advertiserFilter = getFilterQuery('advertiser', 'multiple');
    if (parentFilter && !Array.isArray(parentFilter) && parentFilter.value) {
      setParentValue(parentFilter);
    } else {
      setParentValue(null);
    }

    if (Array.isArray(advertiserFilter)) {
      setAdvertiserValue(advertiserFilter);
    } else {
      setAdvertiserValue([]);
    }
  }, [router.asPath]);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId', defaultValue: StatusType.Active },
    { key: 'parentId' },
    { key: 'advertiserId' },
    { key: 'userId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllCampaign,
  } = useSWR({ key: 'campaignList', filters, selectedDate }, payload => {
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
          ...(status !== 'all' && {
            ...getStatusWithLiveFilter(status as any),
          }),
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

  const onSuspendClick = (campaign: Campaign) => {
    showDialog({
      title: 'Disable Campaign ?',
      variant: 'danger',
      description: (
        <Typography>
          This action will suspend <strong>{campaign.name}</strong> campaign, resulting in the disabling of all
          associated Ad Items. Are you sure you would like to proceed?
        </Typography>
      ),
      confirmButtonProps: {
        label: 'Yes, Disable',
        'data-testid': 'campaign-confirm-disable-button',
        onClick: () => {
          campaignService
            .archiveCampaign({ id: campaign.id as string })
            .then(response => {
              if (response?.archiveCampaign?.id) {
                showAlert('Campaign Archived Successfully', AlertVariant.SUCCESS, 'campaign-archived-success-message');
                getAllCampaign();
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

  const onStatusClick = (campaign: Campaign) => {
    handleCampaignStatusUpdate(campaign, () => getAllCampaign());
  };

  const onDuplicateClick = (campaign: Campaign) => {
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

  const columns = getCampaignColumns({
    isAdvertiser,
    hasEditPermission,
    onEditClick,
    onSuspendClick,
    onStatusClick,
    onDuplicateClick,
  });

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      ...getCommonFilterConfigs(['parent', 'advertiser', 'user']),
      { key: 'status', mode: 'single', customChecker: () => filters && filters.statusId !== StatusType.Active },
    ],
    filters,
    selectedDate,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(
    [],
    {
      pageNo: 1,
      pageSize: 10,
      sortType: '-',
      sortBy: 'createdAt',
      statusId: StatusType.Active,
    },
    [
      () => setSelectedDate({ startDate: null, endDate: null }),
      () => setDateFilterKey(prev => prev + 1),
      () => setParentFilterKey(prev => prev + 1),
      () => setAdvertiserFilterKey(prev => prev + 1),
      () => setParentValue(null),
      () => setAdvertiserValue([]),
    ],
  );

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            placeholder="Search for Campaigns"
            initialValue={filters.search}
            onSearch={search => updateRegularQuery({ search })}
            data-testid="Campaign search input"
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
            mode="single"
            placeholder="Status"
            fallback="Active"
            initialValue={getFilterQuery('status') || { label: 'Active', value: StatusType.Active }}
            options={STATUS_OPTIONS_WITH_LIVE}
            onChange={value => updateFilterQuery('status', value)}
            testId="campaign-status-filter-button"
          />
          <UsersDropdown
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
        <div className={styles.actions_container}>
          <DateRangeFilter key={`date-${dateFilterKey}`} onDateChange={setSelectedDate} withoutUTCConversion />
          <ColumnToggle
            enableColumnHiding={enableColumnHiding}
            columns={columns}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          <ClearAllFilter isVisible={filterManager.hasAnySelections()} onClick={clearAllFilters} />
        </div>
      </div>
      <DataTable
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.content as Campaign[]) ?? []}
        fixedColumns={{ left: 1, right: 1 }}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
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
      <DuplicateCampaign
        isVisible={isDuplicateDialogVisible}
        campaign={selectedCampaign.current}
        handleDialogClose={handleDuplicateDialogClose}
        handleDuplicateComplete={handleDuplicateComplete}
      />
    </div>
  );
};

export default CampaignList;
