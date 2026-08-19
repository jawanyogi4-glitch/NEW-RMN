import {
  useMemo,
  useRef,
  useState,
  useEffect,
  ChangeEventHandler,
} from "react";
import useSWR from "swr";
import { Moment } from "moment";
import { Campaign, SectionType, StatusType, UserType } from "types";
import { PriorityFilters } from "shyftlabs-dsl";
import {
  Button,
  SearchField,
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  type TableRef,
} from "carter-dsl";
import { useRouter } from "next/router";
import CampaignService from "@/services/campaign/campaign.service";
import ROUTES from "@/common/routes";
import useDataTableVisibilityHelper from "@/common/data-table.helper";
import useUser from "@/contexts/user-data/user-data.hook";
import useCampaignPermission from "@/contexts/campaign-permission/campaign-permission.hook";
import {
  getStatusWithLiveFilter,
  useCampaignNavHelper,
} from "@/modules/campaign/helpers/campaign-navigation.helper";
import { showDialog } from "@/redux/actions";
import useAlert from "@/contexts/alert/alert.hook";
import { AlertVariant } from "@/contexts/alert/alert.provider";
import logger from "@/common/logger";
import { useQueryHelper } from "@/common/query-helper.hook";
import { STATUS_OPTIONS_WITH_LIVE } from "@/common/picker-options";
import {
  createFilterManager,
  getCommonFilterConfigs,
} from "@/common/helpers/filter-helper";
import AdvertiserDropdown from "@/components/dropdowns/advertiser-dropdown.component";
import ParentCompanyDropdown from "@/components/dropdowns/parent-company-dropdown.component";
import { SelectList } from "@/types/common";
import UsersDropdown from "@/components/dropdowns/user-dropdown.component";
import useConfigs from "@/contexts/app-configs/app-configs.hooks";
import ClearAllFilter from "@/components/clear-all-filter/clear-all-filter.component";
import { DATE_FORMAT } from "@/common/constants";
import { getCampaignColumns } from "../helpers/campaign-columns.helper";
import styles from "../styles/campaign-list.module.scss";
import DuplicateCampaign from "../submodule/duplicate-campaign/container/duplicate-campaign.container";
import DateRangeFilter from "../../../components/date-range-filter/DateRangeFilter.component";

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
    updateFilterQuery,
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
  const [parentFilterKey, setParentFilterKey] = useState(0);
  const [advertiserFilterKey, setAdvertiserFilterKey] = useState(0);
  const [parentValue, setParentValue] = useState<SelectList | null>(null);
  const [advertiserValue, setAdvertiserValue] = useState<Array<SelectList>>([]);
  const { showAlert } = useAlert();
  const campaignService = useMemo(() => new CampaignService(), []);
  const selectedCampaign = useRef<Campaign>();
  const [isDuplicateDialogVisible, setIsDuplicateDialogVisible] =
    useState<boolean>(false);
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);

  const handleSearchChange: ChangeEventHandler<HTMLInputElement> = (event) => {
    const search = event.target.value.trim();
    if (search === (getRegularQuery("search") || "")) return;
    updateRegularQuery({ search });
  };

  // Sync dropdown values with URL query parameters
  useEffect(() => {
    const parentFilter = getFilterQuery("parent");
    const advertiserFilter = getFilterQuery("advertiser", "multiple");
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
    { key: "pageNo", defaultValue: 1 },
    { key: "pageSize", defaultValue: 10 },
    { key: "search" },
    { key: "statusId", defaultValue: StatusType.Active },
    { key: "parentId" },
    { key: "advertiserId" },
    { key: "userId" },
    { key: "sortType", defaultValue: "-" },
    { key: "sortBy", defaultValue: "createdAt" },
  ] as const);

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllCampaign,
  } = useSWR({ key: "campaignList", filters, selectedDate }, (payload) => {
    const {
      pageNo,
      pageSize,
      statusId: status,
      advertiserId,
      search,
      sortType,
      sortBy,
      userId,
    } = payload.filters;
    const isRoleFilter = [UserType.Advertiser, UserType.Publisher].includes(
      userId as any,
    );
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

    return campaignService.getAllCampaign(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: `${sortType}${sortBy}`,
        filters: {
          ...(status !== "all" && {
            ...getStatusWithLiveFilter(status as any),
          }),
          ...(advertiserId?.split(",").length && {
            advertiserIds: advertiserId
              ?.split(",")
              ?.map((item) => Number(item)),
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
      title: "Disable Campaign ?",
      variant: "danger",
      description: (
        <Typography>
          This action will suspend <strong>{campaign.name}</strong> campaign,
          resulting in the disabling of all associated Ad Items. Are you sure
          you would like to proceed?
        </Typography>
      ),
      confirmButtonProps: {
        label: "Yes, Disable",
        "data-testid": "campaign-confirm-disable-button",
        onClick: () => {
          campaignService
            .archiveCampaign({ id: campaign.id as string })
            .then((response) => {
              if (response?.archiveCampaign?.id) {
                showAlert(
                  "Campaign Archived Successfully",
                  AlertVariant.SUCCESS,
                  "campaign-archived-success-message",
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
        label: "Cancel",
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
      ...getCommonFilterConfigs(["parent", "advertiser", "user"]),
      {
        key: "status",
        mode: "single",
        customChecker: () => filters && filters.statusId !== StatusType.Active,
      },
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
      sortType: "-",
      sortBy: "createdAt",
      statusId: StatusType.Active,
    },
    [
      () => setSelectedDate({ startDate: null, endDate: null }),
      () => setDateFilterKey((prev) => prev + 1),
      () => setParentFilterKey((prev) => prev + 1),
      () => setAdvertiserFilterKey((prev) => prev + 1),
      () => setParentValue(null),
      () => setAdvertiserValue([]),
    ],
  );

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.search_row}>
          <div className={styles.search_field_wrap}>
            <SearchField
              data-testid="Campaign search input"
              placeholder="Search for Campaigns"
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
            <ClearAllFilter
              isVisible={filterManager.hasAnySelections()}
              onClick={clearAllFilters}
            />
          </div>
        </div>
        {/* Secondary filters row */}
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
          <PriorityFilters
            mode="single"
            placeholder="Status"
            fallback="Active"
            initialValue={
              getFilterQuery("status") || {
                label: "Active",
                value: StatusType.Active,
              }
            }
            options={STATUS_OPTIONS_WITH_LIVE}
            onChange={(value) => updateFilterQuery("status", value)}
            testId="campaign-status-filter-button"
          />
          <UsersDropdown
            dropdownOptions={{
              mode: "single",
              initialValue: getFilterQuery("user"),
              onChange: (value) => updateFilterQuery("user", value),
            }}
            baseList={
              isAdvertiser
                ? []
                : [
                    { label: "All Publishers", value: UserType.Publisher },
                    { label: "All Advertisers", value: UserType.Advertiser },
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
        columns={columns}
        loading={isLoading || isValidating}
        data={(data?.content as Campaign[]) ?? []}
        enableRowSelection
        fixedColumns={{ left: 1, right: 1 }}
        tableTitle={({ totalCount }) => (
          <Typography>{`Items Found: ${totalCount || "--"}`}</Typography>
        )}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: [
            {
              id: filters.sortBy ?? "createdAt",
              desc: filters.sortType === "-",
            },
          ],
        }}
        onPaginationChange={(next) => {
          updateRegularQuery(
            {
              pageNo: next.pageNo,
              pageSize: next.pageSize,
              sortBy: next.sort?.[0]?.id ?? "createdAt",
              sortType: next.sort?.[0]?.desc ? "-" : "+",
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
