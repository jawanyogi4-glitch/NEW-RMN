import { PriorityFilters } from "shyftlabs-dsl";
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
} from "carter-dsl";
import { AdItem, StatusType } from "types";
import useSWR from "swr";
import { Moment } from "moment";
import { ChangeEventHandler, useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { useQueryHelper } from "@/common/query-helper.hook";
import { DATE_FORMAT } from "@/common/constants";
import useDataTableVisibilityHelper from "@/common/data-table.helper";
import AdItemService from "@/services/ad-item/ad-item.service";
import {
  getStatusWithLiveFilter,
  useAdItemHelper,
} from "@/modules/campaign/helpers/campaign-navigation.helper";
import useUser from "@/contexts/user-data/user-data.hook";
import useCampaignPermission from "@/contexts/campaign-permission/campaign-permission.hook";
import { showDialog } from "@/redux/actions";
import logger from "@/common/logger";
import useConfigs from "@/contexts/app-configs/app-configs.hooks";
import ROUTES from "@/common/routes";
import useFeatureFlag from "@/common/hooks/feature-flag.hook";
import { useAdvertiserForDropdown } from "@/contexts/advertiser/advertiser.hook";
import styles from "../styles/ad-item-list.module.scss";
import { getAdItemColumns } from "../helpers/campaign-columns.helper";
import DuplicateAdItem from "../submodule/duplicate-ad-item/container/duplicate-ad-item.container";
import DateRangeFilter from "../../../components/date-range-filter/DateRangeFilter.component";
import {
  getAdItemFilterGroups,
  getAdItemFilterValue,
  getAdItemFilterUpdates,
} from "../helpers/campaign-filter.helper";

const AdItemList = () => {
  const router = useRouter();
  const tableRef = useRef<TableRef<AdItem>>(null);
  const { isAdvertiser, isPublisher } = useUser();
  const { hasFullAccess } = useCampaignPermission();
  const {
    getQueriesForAPI,
    updateRegularQuery,
    getFilterQuery,
    updateMultipleFilterQueries,
    getRegularQuery,
  } = useQueryHelper();
  const { handleAdItemEdit, onStatusClick, onSuspendClick, onViewClick } =
    useAdItemHelper();
  const { enableColumnHiding } = useConfigs();
  const { enableSharedWalletAtCampaignLevel } = useFeatureFlag();
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });
  const [dateFilterKey, setDateFilterKey] = useState(0);
  const [loadAdvertiserData, setLoadAdvertiserData] = useState<boolean>(false);

  const handleSearchChange: ChangeEventHandler<HTMLInputElement> = (event) => {
    const search = event.target.value.trim();
    if (search === (getRegularQuery("search") || "")) return;
    updateRegularQuery({ search });
  };

  const filters = getQueriesForAPI([
    { key: "pageNo", defaultValue: 1 },
    { key: "pageSize", defaultValue: 10 },
    { key: "search" },
    { key: "statusId", defaultValue: StatusType.Active },
    { key: "advertiserId" },
    { key: "adTypeId" },
    { key: "sortType", defaultValue: "-" },
    { key: "sortBy", defaultValue: "updatedAt" },
    { key: "sharedWalletId" },
    { key: "goalTypeId" },
  ] as const);

  const adItemService = useMemo(() => new AdItemService(), []);
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
  const selectedAdItem = useRef<AdItem>();

  const {
    isLoading,
    isValidating,
    data,
    mutate: getAllAdItem,
  } = useSWR({ key: "adItemList", ...filters, selectedDate }, (payload) => {
    const {
      pageNo,
      pageSize,
      statusId: status,
      search,
      advertiserId,
      sortType,
      sortBy,
      adTypeId: adType,
      sharedWalletId,
      goalTypeId: goalType,
    } = payload;
    const startDateFilter = selectedDate.startDate
      ? selectedDate.startDate
          .clone()
          .startOf("day")
          .format(DATE_FORMAT.DEFAULT_DATE_TIME)
      : undefined;
    const endDateFilter = selectedDate.endDate
      ? selectedDate.endDate
          .clone()
          .endOf("day")
          .format(DATE_FORMAT.DEFAULT_DATE_TIME)
      : undefined;
    return adItemService.getAdItems(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: `${sortType}${sortBy}`,
        filters: {
          adType,
          ...(status !== "all" && {
            ...getStatusWithLiveFilter(status as any),
          }),
          ...(advertiserId?.split(",").length && {
            advertiserIds: advertiserId?.split(","),
          }),
          ...(sharedWalletId && { sharedWalletId }),
          ...(goalType && { goalType }),
          search,
          startDateFilter,
          endDateFilter,
        },
      },
      { silent: true },
    );
  });

  const handleAdItemDuplicate = (adItem: AdItem) => {
    selectedAdItem.current = adItem;
    setIsDrawerVisible(true);
  };

  const handleDuplicateDialogClose = () => {
    selectedAdItem.current = undefined;
    setIsDrawerVisible(false);
  };

  const handleDuplicateComplete = (duplicateAdItemId: string) => {
    handleDuplicateDialogClose();
    router.push(`${ROUTES.AD_ITEM.BASE}/${duplicateAdItemId}`);
  };

  const {
    advertiserList,
    isLoading: isLoadingAdvertiser,
    totalCount: advertiserTotalCount,
    handleScroll: handleAdvertiserScroll,
    handleSearch: handleAdvertiserSearch,
  } = useAdvertiserForDropdown({}, loadAdvertiserData);

  const filterGroups = useMemo(
    () =>
      getAdItemFilterGroups({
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
    () => getAdItemFilterValue({ getFilterQuery }),
    [getFilterQuery],
  );

  const handleFilterChange = (value: TableFilterValue) => {
    updateMultipleFilterQueries(
      getAdItemFilterUpdates({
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
        sortBy: next.sort?.[0]?.id ?? "updatedAt",
        sortType: next.sort?.[0]?.desc ? "-" : "+",
      },
      { resetPage: false },
    );
  };

  const columns = getAdItemColumns({
    onEditClick: (adItem) => handleAdItemEdit(adItem),
    onDuplicateClick: (adItem) => handleAdItemDuplicate(adItem),
    onSuspendClick: (adItem) => onSuspendClick(adItem, getAllAdItem),
    onStatusClick: (adItem) => onStatusClick(adItem, getAllAdItem),
    onViewClick: (adItem) => onViewClick(adItem),
    hasEditPermission: hasFullAccess,
    isAdvertiser,
    isSharedWalletEnabled: enableSharedWalletAtCampaignLevel,
  });

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          key="search-ad-items"
          placeholder="Search ad items"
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
            triggerAriaLabel="Ad item filters"
          />
        </div>
      </div>
      <Table
        ref={tableRef}
        columns={columns}
        loading={isLoading || isValidating}
        data={(data?.data?.adItems?.content as AdItem[]) ?? []}
        enableRowSelection
        fixedColumns={{ left: 1, right: 1 }}
        tableTitle={({ totalCount }) => (
          <Typography>{`Ad Items Found: ${totalCount || "--"}`}</Typography>
        )}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.adItems?.totalCount),
          sort: [
            {
              id: filters.sortBy ?? "updatedAt",
              desc: filters.sortType === "-",
            },
          ],
        }}
        onPaginationChange={handlePaginationChange}
      />
      <DuplicateAdItem
        isVisible={isDrawerVisible}
        adItem={selectedAdItem.current}
        handleDialogClose={handleDuplicateDialogClose}
        handleDialogApply={handleDuplicateComplete}
      />
    </div>
  );
};

export default AdItemList;
