import {
  useMemo,
  useCallback,
  useRef,
  useState,
  useEffect,
  ChangeEventHandler,
} from 'react';
import useSWR from 'swr';
import { Moment } from 'moment';
import { Campaign, SectionType, StatusType, UserType } from 'types';
import {
  Button,
  SearchField,
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  type TableFilterValue,
  type TablePaginationState,
  type TableRef,
} from 'carter-dsl';
import { useRouter } from 'next/router';
import CampaignService from '@/services/campaign/campaign.service';
import ROUTES from '@/common/routes';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import {
  getStatusWithLiveFilter,
  useCampaignNavHelper,
} from '@/modules/campaign/helpers/campaign-navigation.helper';
import { showDialog } from '@/redux/actions';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import logger from '@/common/logger';
import { useQueryHelper } from '@/common/query-helper.hook';
import { StatusType as ST } from 'types';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { DATE_FORMAT } from '@/common/constants';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import { getCampaignColumns } from '../helpers/campaign-columns.helper';
import {
  getCampaignFilterGroups,
  getCampaignFilterValue,
  getCampaignFilterUpdates,
} from '../helpers/campaign-filter.helper';
import styles from '../styles/campaign-list.module.scss';
import DuplicateCampaign from '../submodule/duplicate-campaign/container/duplicate-campaign.container';
import DateRangeFilter from '../../../components/date-range-filter/DateRangeFilter.component';

const CampaignList: React.FC = () => {
  const router = useRouter();
  const tableRef = useRef<TableRef<Campaign>>(null);
  const { isAdvertiser, isPublisher } = useUser();
  const { enableColumnHiding } = useConfigs();
  const { handleCampaignEdit: onEditClick, handleCampaignStatusUpdate } =
    useCampaignNavHelper();
  const {
    getQueriesForAPI,
    updateRegularQuery,
    getFilterQuery,
    updateMultipleFilterQueries,
    getRegularQuery,
  } = useQueryHelper();
  const { hasFullAccess: hasEditPermission } = useCampaignPermission();
  const { columnVisibility, handleColumnVisibilityChange } =
    useDataTableVisibilityHelper();
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });
  const [dateFilterKey, setDateFilterKey] = useState(0);
  const { showAlert } = useAlert();
  const campaignService = useMemo(() => new CampaignService(), []);
  const selectedCampaign = useRef<Campaign>();
  const [isDuplicateDialogVisible, setIsDuplicateDialogVisible] =
    useState<boolean>(false);
  const [loadAdvertiserData, setLoadAdvertiserData] = useState<boolean>(false);

  const handleSearchChange = useCallback<ChangeEventHandler<HTMLInputElement>>(
    (event) => {
      const search = event.target.value.trim();
      if (search === (getRegularQuery('search') || '')) return;
      updateRegularQuery({ search });
    },
    [getRegularQuery, updateRegularQuery],
  );

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId', defaultValue: StatusType.Active },
    { key: 'advertiserId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllCampaign,
  } = useSWR({ key: 'campaignList', filters, selectedDate }, (payload) => {
    const {
      pageNo,
      pageSize,
      statusId: status,
      advertiserId,
      search,
      sortType,
      sortBy,
    } = payload.filters;
    const startDateFilter = selectedDate.startDate
      ? selectedDate.startDate
          .clone()
          .startOf('day')
          .format(DATE_FORMAT.DEFAULT_DATE_TIME)
      : undefined;
    const endDateFilter = selectedDate.endDate
      ? selectedDate.endDate
          .clone()
          .endOf('day')
          .format(DATE_FORMAT.DEFAULT_DATE_TIME)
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
            advertiserIds: advertiserId
              ?.split(',')
              ?.map((item) => Number(item)),
          }),
          search,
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
          This action will suspend <strong>{campaign.name}</strong> campaign,
          resulting in the disabling of all associated Ad Items. Are you sure
          you would like to proceed?
        </Typography>
      ),
      confirmButtonProps: {
        label: 'Yes, Disable',
        'data-testid': 'campaign-confirm-disable-button',
        onClick: () => {
          campaignService
            .archiveCampaign({ id: campaign.id as string })
            .then((response) => {
              if (response?.archiveCampaign?.id) {
                showAlert(
                  'Campaign Archived Successfully',
                  AlertVariant.SUCCESS,
                  'campaign-archived-success-message',
                );
                getAllCampaign();
              }
            })
            .catch((err) => {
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

  // ─── Advertiser dropdown for filter ──────────────────────────────────────
  const {
    advertiserList,
    isLoading: isLoadingAdvertiser,
    totalCount: advertiserTotalCount,
    handleScroll: handleAdvertiserScroll,
    handleSearch: handleAdvertiserSearch,
  } = useAdvertiserForDropdown({}, loadAdvertiserData);

  const filterGroups = useMemo(
    () =>
      getCampaignFilterGroups({
        isPublisher,
        advertiserList,
        advertiserTotalCount,
        isLoadingAdvertiser,
        onAdvertiserSearch: handleAdvertiserSearch,
        onAdvertiserOpen: () => setLoadAdvertiserData(true),
        onAdvertiserLoadMore: handleAdvertiserScroll,
      }),
    [
      isPublisher,
      advertiserList,
      advertiserTotalCount,
      isLoadingAdvertiser,
      handleAdvertiserSearch,
      handleAdvertiserScroll,
    ],
  );

  const filterValue = useMemo(
    () => getCampaignFilterValue({ getFilterQuery }),
    [getFilterQuery],
  );

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(
      getCampaignFilterUpdates({
        value,
        defaultStatus: StatusType.Active,
      }),
    );
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id ?? 'createdAt',
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="Campaign search input"
          placeholder="Search for Campaigns"
          defaultValue={filters.search}
          debounceMs={1000}
          onChange={handleSearchChange}
        />
        <div className={styles.actions}>
          <DateRangeFilter
            key={`date-${dateFilterKey}`}
            onDateChange={setSelectedDate}
            withoutUTCConversion
          />
          {enableColumnHiding && (
            <TableColumnVisibility
              tableRef={tableRef as React.RefObject<TableRef<unknown> | null>}
            />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={handleFilterChange}
            triggerAriaLabel="Campaign filters"
          />
        </div>
      </div>
      <Table
        ref={tableRef}
        columns={columns}
        loading={isLoading || isValidating}
        data={(data?.content as Campaign[]) ?? []}
        enableRowSelection
        fixedColumns={{ left: 1, right: 1 }}
        tableTitle={({ totalCount }) => (
          <Typography>{`Campaigns Found: ${totalCount || '--'}`}</Typography>
        )}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: [
            {
              id: filters.sortBy ?? 'createdAt',
              desc: filters.sortType === '-',
            },
          ],
        }}
        onPaginationChange={handlePaginationChange}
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
