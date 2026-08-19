import { PriorityFilters } from "shyftlabs-dsl";
import {
  Button,
  SearchField,
  Table,
  TableColumnVisibility,
  Typography,
  type TableRef,
} from "carter-dsl";
import { AdItem, StatusType } from "types";
import useSWR from "swr";
import { Moment } from "moment";
import { ChangeEventHandler, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { useQueryHelper } from "@/common/query-helper.hook";
import {
  createFilterManager,
  getCommonFilterConfigs,
} from "@/common/helpers/filter-helper";
import AdvertiserDropdown from "@/components/dropdowns/advertiser-dropdown.component";
import ParentCompanyDropdown from "@/components/dropdowns/parent-company-dropdown.component";
import {
  AD_TYPE_OPTIONS,
  GOAL_OPTIONS,
  STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW,
} from "@/common/picker-options";
import { DATE_FORMAT } from "@/common/constants";
import useDataTableVisibilityHelper from "@/common/data-table.helper";
import AdItemService from "@/services/ad-item/ad-item.service";
import {
  getStatusWithLiveFilter,
  useAdItemHelper,
} from "@/modules/campaign/helpers/campaign-navigation.helper";
import useUser from "@/contexts/user-data/user-data.hook";
import useCampaignPermission from "@/contexts/campaign-permission/campaign-permission.hook";
import { SelectList } from "@/types/common";
import { showDialog } from "@/redux/actions";
import logger from "@/common/logger";
import { DataTableActions } from "@/types/common";
import useConfigs from "@/contexts/app-configs/app-configs.hooks";
import ROUTES from "@/common/routes";
import useFeatureFlag from "@/common/hooks/feature-flag.hook";
import ClearAllFilter from "@/components/clear-all-filter/clear-all-filter.component";
import SharedWalletDropdown from "@/components/dropdowns/shared-wallet-dropdown.component";
import styles from "../styles/ad-item-list.module.scss";
import { getAdItemColumns } from "../helpers/campaign-columns.helper";
import DuplicateAdItem from "../submodule/duplicate-ad-item/container/duplicate-ad-item.container";
import DateRangeFilter from "../../../components/date-range-filter/DateRangeFilter.component";

const AdItemList = () => {
  const router = useRouter();
  const tableRef = useRef<TableRef<AdItem>>(null);
  const { isAdvertiser, isPublisher } = useUser();
  const { hasFullAccess } = useCampaignPermission();
  const {
    getQueriesForAPI,
    updateRegularQuery,
    getFilterQuery,
    updateFilterQuery,
    updateMultipleFilterQueries,
    getRegularQuery,
  } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } =
    useDataTableVisibilityHelper();
  const { handleAdItemEdit, onStatusClick, onSuspendClick, onViewClick } =
    useAdItemHelper();
  const { enableColumnHiding } = useConfigs();
  const [parentValue, setParentValue] = useState<SelectList | null>(null);
  const [advertiserValue, setAdvertiserValue] = useState<Array<SelectList>>([]);
  const { enableSharedWalletAtCampaignLevel } = useFeatureFlag();
  const [selectedDate, setSelectedDate] = useState<{
    startDate: Moment | null;
    endDate: Moment | null;
  }>({ startDate: null, endDate: null });
  const [dateFilterKey, setDateFilterKey] = useState(0);
  const [parentFilterKey, setParentFilterKey] = useState(0);
  const [advertiserFilterKey, setAdvertiserFilterKey] = useState(0);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const handleSearchChange: ChangeEventHandler<HTMLInputElement> = (event) => {
    const search = event.target.value.trim();
    if (search === (getRegularQuery("search") || "")) return;
    updateRegularQuery({ search });
  };

  const GOAL_PICKER_OPTIONS = [
    GOAL_OPTIONS.CPC,
    GOAL_OPTIONS.CPM,
    GOAL_OPTIONS.FLAT_RATE,
  ];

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
          sharedWalletId,
          search,
          startDateFilter,
          endDateFilter,
          goalType,
        },
      },
      { silent: true },
    );
  });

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

  const handleAdItemDuplicate = (adItem: AdItem) => {
    selectedAdItem.current = adItem;
    setIsDrawerVisible(true);
  };

  const handleMultipleSuspendClick = ({
    selected,
    resetRowSelection,
  }: DataTableActions<AdItem>) => {
    showDialog({
      title: "Disable Ad Items(s) ?",
      variant: "danger",
      description: `This action will suspend ${selected.length ?? 0} Ad Item(s).`,
      confirmButtonProps: {
        label: "Yes, Suspend",
        onClick: () => {
          const variables = selected.map((adItem) => ({
            id: adItem.id as string,
            status: StatusType.Inactive,
          }));
          adItemService
            .updateMultipleAdItemStatus(variables)
            .then(() => {
              getAllAdItem();
              resetRowSelection();
            })
            .catch((err) => {
              logger.error(err);
            });
        },
      },
      rejectButtonProps: {
        label: "Cancel",
      },
    });
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    getCommonFilterConfigs([
      "parent",
      "advertiser",
      "status",
      "adType",
      "goalType",
      "sharedWallet",
    ]),
    filters,
    selectedDate,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(["tab"], {}, [
    () => setSelectedDate({ startDate: null, endDate: null }),
    () => setDateFilterKey((prev) => prev + 1),
    () => setParentFilterKey((prev) => prev + 1),
    () => setAdvertiserFilterKey((prev) => prev + 1),
    () => setParentValue(null),
    () => setAdvertiserValue([]),
  ]);

  const columns = getAdItemColumns({
    onEditClick: handleAdItemEdit,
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
      <div className={styles.header_container}>
        <div className={styles.search_row}>
          <div className={styles.search_field_wrap}>
            <SearchField
              key="search-ad-items"
              placeholder="Search ad items"
              defaultValue={filters.search}
              debounceMs={1000}
              onChange={handleSearchChange}
            />
          </div>
          <div className={styles.actions_container}>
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
              <ClearAllFilter
                onClearAll={clearAllFilters}
                className="custom-clear-all"
              />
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
                  { key: "parent", value: value ? [value] : [] },
                  { key: "advertiser", value: advertiserMappings },
                ]);
              }}
              testId="parent-filter-dropdown"
            />
          )}
          <AdvertiserDropdown
            key={`advertiser-${parentValue?.value || "none"}-${advertiserFilterKey}`}
            mode="multiple"
            initialValue={
              advertiserValue.length > 0
                ? advertiserValue
                : (getFilterQuery("advertiser", "multiple") ?? [])
            }
            parentCompanyId={parentValue?.value}
            onChange={(value) => {
              setAdvertiserValue(value);
              updateFilterQuery("advertiser", value);
            }}
            testId="campaign-advertiser-filter-dropdown"
          />
          {enableSharedWalletAtCampaignLevel && (
            <SharedWalletDropdown
              mode="single"
              initialValue={getFilterQuery("sharedWallet", "single")}
              onChange={(value) => updateFilterQuery("sharedWallet", value)}
            />
          )}
          <PriorityFilters
            key={`status-${router.asPath}`}
            mode="single"
            placeholder="Status"
            initialValue={
              getFilterQuery("status") || {
                label: "Active",
                value: StatusType.Active,
              }
            }
            options={STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW}
            onChange={(value) => updateFilterQuery("status", value)}
          />
          <PriorityFilters
            key={`adType-${router.asPath}`}
            mode="single"
            placeholder="Type"
            initialValue={getFilterQuery("adType")}
            options={AD_TYPE_OPTIONS}
            isOptionEqualToValue={(opt, value) => opt.value === value?.value}
            onChange={(value) => updateFilterQuery("adType", value)}
          />
          <PriorityFilters
            key={`goalType-${router.asPath}`}
            mode="single"
            placeholder="Bidding Strategy"
            initialValue={getFilterQuery("goalType")}
            options={GOAL_PICKER_OPTIONS}
            isOptionEqualToValue={(opt, value) => opt.value === value?.value}
            onChange={(value) => updateFilterQuery("goalType", value)}
          />
        </div>
        )}
      </div>
      <Table
        ref={tableRef}
        loading={isLoading || isValidating}
        columns={columns}
        fixedColumns={{ left: 1, right: 1 }}
        enableRowSelection={
          isPublisher
            ? (row) =>
                !!hasFullAccess &&
                ![
                  StatusType.Inactive,
                  StatusType.Completed,
                  StatusType.Pending,
                ].includes(row.original.status as StatusType) &&
                !(
                  row.original.status === StatusType.Active &&
                  row.original.underReview
                )
            : undefined
        }
        data={(data?.data?.adItems.content as AdItem[]) ?? []}
        tableTitle={({ totalCount }) => (
          <Typography>{`Items Found: ${totalCount || "--"}`}</Typography>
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
        onPaginationChange={(next) => {
          updateRegularQuery(
            {
              pageNo: next.pageNo,
              pageSize: next.pageSize,
              sortBy: next.sort?.[0]?.id ?? "updatedAt",
              sortType: next.sort?.[0]?.desc ? "-" : "+",
            },
            { resetPage: false },
          );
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

export default AdItemList;
