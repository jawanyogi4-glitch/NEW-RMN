import { useRouter } from 'next/router';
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
import { Campaign, SectionType, StatusType, UserType } from 'types';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Moment } from 'moment';
import useSWR from 'swr';
import useUser from '@/contexts/user-data/user-data.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import ROUTES from '@/common/routes';
import CampaignService from '@/services/campaign/campaign.service';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { DATE_FORMAT } from '@/common/constants';
import styles from '../styles/archive-campaign-list.module.scss';
import { getArchivedCampaignColumns } from '../helpers/campaign-columns.helper';
import DateRangeFilter from '../../../components/date-range-filter/DateRangeFilter.component';
import DuplicateCampaign from '../submodule/duplicate-campaign/container/duplicate-campaign.container';
import {
  getArchiveCampaignFilterGroups,
  getArchiveCampaignFilterValue,
  getArchiveCampaignFilterUpdates,
} from '../helpers/campaign-filter.helper';

const ArchiveCampaignList = () => {
  const router = useRouter();
  const { isAdvertiser, isPublisher } = useUser();
  const { getQueriesForAPI, updateRegularQuery, getFilterQuery, updateMultipleFilterQueries } =
    useQueryHelper();
  const { hasFullAccess: hasEditPermission } = useCampaignPermission();
  const tableRef = useRef<TableRef<Campaign>>(null);
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });
  const [dateFilterKey, setDateFilterKey] = useState(0);
  const campaignService = useMemo(() => new CampaignService(), []);
  const { enableColumnHiding } = useConfigs();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId', defaultValue: 'all' },
    { key: 'advertiserId' },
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
    const { pageNo, pageSize, statusId: status, advertiserId, search, sortType, sortBy } = payload.filters;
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
          startDateFilter,
          endDateFilter,
        },
      },
      { silent: true },
    );
  });

  const handleSearchChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const search = event.target.value.trim();
      updateRegularQuery({ search });
    },
    [updateRegularQuery],
  );

  const filterGroups = useMemo(() => getArchiveCampaignFilterGroups(), []);

  const filterValue = useMemo(
    () => getArchiveCampaignFilterValue({ getFilterQuery }),
    [getFilterQuery],
  );

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(getArchiveCampaignFilterUpdates({ value }));
  };

  const handlePaginationChange = (next: TablePaginationState) => {
    updateRegularQuery(
      {
        pageNo: next.pageNo,
        pageSize: next.pageSize,
        sortBy: next.sort?.[0]?.id,
        sortType: next.sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  const columns = getArchivedCampaignColumns({
    onDuplicateClick,
    hasEditPermission,
    isAdvertiser,
  });

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          key="search-archived-campaigns"
          placeholder="Search archived campaigns"
          defaultValue={filters.search}
          debounceMs={1000}
          onChange={handleSearchChange}
        />
        <div className={styles.actions}>
          <DateRangeFilter key={`date-${dateFilterKey}`} onDateChange={setSelectedDate} withoutUTCConversion />
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={handleFilterChange}
            triggerAriaLabel="Archive campaign filters"
          />
        </div>
      </div>
      <Table
        ref={tableRef}
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.content as Campaign[]) ?? []}
        enableRowSelection
        fixedColumns={{ left: 1, right: 1 }}
        tableTitle={({ totalCount }) => (
          <Typography>{`Archived Campaigns Found: ${totalCount || '--'}`}</Typography>
        )}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: [{ id: filters.sortBy ?? 'status', desc: filters.sortType === '-' }],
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

export default ArchiveCampaignList;
