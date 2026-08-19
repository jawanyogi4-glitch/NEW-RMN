import {
  carterColors,
  Chip,
  ColumnDef,
  createColumnHelper,
  Typography,
} from "carter-dsl";
import { AdItem, AdItemType, Campaign, GoalType, StatusType } from "types";
import ROUTES from "@/common/routes";
import { LabelToolTip, RoundingTooltip } from "@/components/tooltip";
import {
  formatNumberWithSuffix,
  getBudgetConsumptionWarning,
  getCompletedRemainingDays,
  isCampaignActionAllowed,
  toTitleCase,
} from "@/common/helpers";
import DataTracker from "@/components/data-grid/data-tracker/data-tracker.component";
import ItemWithWarning from "@/components/item-with-warning/item-with-warning.component";
import NumericHelper from "@/components/numeric-helper/numeric-helper.component";
import DateTime from "@/components/data-grid/date-time/date-time.component";
import {
  AD_ITEM_SIZE,
  DATE_FORMAT,
  DYNAMIC_APPROVAL_TOOLTIP,
} from "@/common/constants";
import MoreMenu from "@/components/menu/menu.component";
import TableMoreItem from "@/components/table-more-item/table-more-item.component";
import { AD_PRIORITY, GOAL_OPTIONS } from "@/common/picker-options";
import { getAdItemOptions } from "@/modules/campaign/helpers/campaign-navigation.helper";
import { DatabaseZapIcon } from "@/lib/icons";
import { getStatusChipIntent } from "@/common/status-chip.helper";

type TGetCampaignColumns = {
  isAdvertiser?: boolean;
  hasEditPermission?: boolean;
  onEditClick: (campaign: Campaign) => void;
  onStatusClick: (campaign: Campaign) => void;
  onSuspendClick: (campaign: Campaign) => void;
  onDuplicateClick: (campaign: Campaign) => void;
};

export const getCampaignColumns = (options: TGetCampaignColumns) => {
  const {
    isAdvertiser,
    hasEditPermission,
    onEditClick,
    onStatusClick,
    onSuspendClick,
    onDuplicateClick,
  } = options;
  const columnHelper = createColumnHelper<Campaign>();
  const columns: ColumnDef<Campaign, any>[] = [];
  columns.push(
    columnHelper.accessor("name", {
      header: "Name",

      enableSorting: true,
      cell: ({ getValue, row }) => (
        <LabelToolTip
          url={`${ROUTES.CAMPAIGN.BASE}/${row.original.id}`}
          label={getValue()}
          trimLength={20}
          testId="campaign-name-cell"
        />
      ),
    }),
    columnHelper.accessor("id", {
      enableSorting: true,
      header: "Campaign ID",
      cell: ({ getValue }) => (
        <Chip label={getValue()} intent="neutral" size="small" />
      ),
    }),
    columnHelper.accessor("advertiserName", {
      header: "Advertiser",
      enableSorting: false,

      cell: ({ getValue }) => <Typography length={20}>{getValue()}</Typography>,
    }),
    columnHelper.accessor("advertiserId", {
      header: "Advertiser ID",

      enableSorting: true,
      cell: ({ getValue }) => (
        <Chip label={getValue()} intent="neutral" size="small" />
      ),
    }),
    columnHelper.accessor("status", {
      header: "Status",
      enableSorting: true,

      cell: ({ getValue, row }) => (
        <Chip
          label={toTitleCase(getValue() ?? "")}
          intent={getStatusChipIntent(getValue(), !!row.original.isLive)}
          size="small"
        />
      ),
    }),
    columnHelper.display({
      header: "Time Elapsed",
      enableSorting: false,

      cell: ({ row }) => {
        const { completed, difference, diffType } = getCompletedRemainingDays({
          startDate: row.original.startDate,
          endDate: row.original.endDate,
        });
        return (
          <DataTracker
            startValue={Math.max(completed, 0)}
            endValue={difference}
            postText={diffType}
          />
        );
      },
    }),
    columnHelper.display({
      header: "Ad Spend / Total Budget",

      enableSorting: false,
      cell: ({ row }) => (
        <DataTracker
          startValue={row.original?.budgetSpent}
          endValue={row.original?.totalBudget}
          tooltipProps={{
            isVisible: ({ percentage }) => percentage >= 80,
            title: "80% or more of the budget is consumed",
            type: "warning",
          }}
          valueFormatter={(value) =>
            `$${formatNumberWithSuffix(value as number, 2)}`
          }
        />
      ),
    }),
    columnHelper.accessor("owner", {
      header: "Owner",
      enableSorting: false,

      cell: ({ getValue }) => <Typography length={20}>{getValue()}</Typography>,
    }),
    columnHelper.accessor("ownerRoleType", {
      header: "Owner Role",

      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography>{toTitleCase(getValue())}</Typography>
      ),
    }),
    columnHelper.accessor("totalBudget", {
      header: () => <RoundingTooltip>Total Budget</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue, row }) => (
        <ItemWithWarning
          label={<NumericHelper value={getValue()} showTooltip />}
          warning={getBudgetConsumptionWarning(row.original)}
        />
      ),
    }),
    columnHelper.accessor("budgetSpent", {
      header: () => <RoundingTooltip>Ad Spend</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} showTooltip fallback="--" />
      ),
    }),
    columnHelper.accessor("startDate", {
      header: "Start Date",
      enableSorting: true,
      cell: ({ getValue }) => (
        <DateTime
          date={getValue()}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
        />
      ),
    }),
    columnHelper.accessor("endDate", {
      header: "End Date",
      enableSorting: true,
      cell: ({ getValue }) => (
        <DateTime
          date={getValue()}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          roundOff
        />
      ),
    }),
    columnHelper.accessor("totalCurrentImpressions", {
      header: "Impressions",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} mode="none" showTooltip />
      ),
    }),
    columnHelper.accessor("totalCurrentClicks", {
      header: "Clicks",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} mode="none" showTooltip />
      ),
    }),
    columnHelper.accessor("ctr", {
      header: () => <RoundingTooltip>CTR</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} mode="percentage" showTooltip />
      ),
    }),
  );
  if (!isAdvertiser) {
    columns.push(
      columnHelper.accessor("cpm", {
        header: () => <RoundingTooltip>Avg CPM</RoundingTooltip>,
        enableSorting: true,
        cell: ({ getValue }) => (
          <NumericHelper value={getValue()} showTooltip fallback="--" />
        ),
      }),
    );
  }
  columns.push(
    columnHelper.accessor("cpc", {
      header: () => <RoundingTooltip>Avg CPC</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} showTooltip fallback="--" />
      ),
    }),
  );
  columns.push(
    columnHelper.accessor("revenue", {
      header: () => <RoundingTooltip>Revenue</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper
          value={getValue()}
          showTooltip
          fallback="--"
          mode="currency"
        />
      ),
    }),
    columnHelper.accessor("roas", {
      header: () => <RoundingTooltip>ROAS</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper
          value={getValue()}
          showTooltip
          mode="none"
          fallback="--"
        />
      ),
    }),
    columnHelper.display({
      id: "options",
      header: "Options",
      enableSorting: false,
      cell: ({ row: { original: row } }) => {
        const isNotActionable = [StatusType.Pending].includes(
          row.status as StatusType,
        );
        if (isNotActionable || !hasEditPermission) {
          return <MoreMenu options={[]} />;
        }
        const options: any[] = [];

        if (isCampaignActionAllowed(row, isAdvertiser)) {
          if (
            ![StatusType.Inactive, StatusType.Completed].includes(
              row.status as StatusType,
            )
          ) {
            options.push({
              label: "Edit Campaign",
              apply: (label: string) => (
                <Typography
                  color={carterColors["text-link"]}
                  data-testid="campaign-edit-option"
                >
                  {label}
                </Typography>
              ),
              onClick: () => onEditClick(row),
            });
          }

          options.push({
            label: "Duplicate Campaign",
            apply: (label: string) => <Typography>{label}</Typography>,
            onClick: () => onDuplicateClick(row),
          });

          if (
            [StatusType.Active, StatusType.Paused].includes(
              row.status as StatusType,
            )
          ) {
            options.push({
              label:
                row.status === StatusType.Active
                  ? "Pause Campaign"
                  : "Resume Campaign",
              onClick: () => onStatusClick(row),
              apply: (label: string) => (
                <Typography
                  data-testid={
                    row.status === StatusType.Active
                      ? "campaign-pause-option"
                      : "campaign-resume-option"
                  }
                  color={
                    row.status === StatusType.Active
                      ? carterColors["yellow-700"]
                      : carterColors["green-700"]
                  }
                >
                  {label}
                </Typography>
              ),
            });
          }

          if (row.status !== StatusType.Inactive) {
            options.push({
              label: "Disable Campaign",
              apply: (label: string) => (
                <Typography
                  color={carterColors["red-700"]}
                  data-testid="campaign-disable-option"
                >
                  {label}
                </Typography>
              ),
              onClick: () => onSuspendClick(row),
            });
          }
        }
        return <MoreMenu options={options} />;
      },
    }),
  );
  return columns;
};

type TGetAdItemColumns = {
  isAdvertiser?: boolean;
  hasEditPermission?: boolean;
  isSharedWalletEnabled?: boolean;
  onEditClick: (adItem: AdItem) => void;
  onDuplicateClick: (adItem: AdItem) => void;
  onSuspendClick: (adItem: AdItem) => void;
  onStatusClick: (adItem: AdItem) => void;
  onViewClick: (adItem: AdItem) => void;
};

export const getAdItemColumns = (options: TGetAdItemColumns) => {
  const {
    onEditClick,
    onDuplicateClick,
    onSuspendClick,
    onStatusClick,
    onViewClick,
    hasEditPermission,
    isAdvertiser,
    isSharedWalletEnabled,
  } = options;
  const columnHelper = createColumnHelper<AdItem>();
  const columns: ColumnDef<AdItem, any>[] = [];
  columns.push(
    columnHelper.accessor("name", {
      header: "Name",
      enableSorting: true,
      cell: ({ row }) => (
        <LabelToolTip
          label={row.original.name as string}
          trimLength={20}
          url={`${ROUTES.AD_ITEM.BASE}/${row.original.id}`}
        />
      ),
    }),
    columnHelper.accessor("id", {
      header: "Ad Item ID",
      enableSorting: true,
      cell: ({ getValue }) => (
        <Chip label={getValue()} intent="neutral" size="small" />
      ),
    }),
    columnHelper.accessor("campaignName", {
      header: "Campaign Name",
      enableSorting: false,
      cell: ({ row }) => (
        <LabelToolTip
          label={row.original.campaignName as string}
          trimLength={20}
          url={`${ROUTES.CAMPAIGN.BASE}/${row.original.campaignId}`}
        />
      ),
    }),
    columnHelper.accessor("campaignId", {
      header: "Campaign ID",
      enableSorting: true,
      cell: ({ getValue }) => (
        <Chip label={getValue()} intent="neutral" size="small" />
      ),
    }),
    columnHelper.accessor("advertiserName", {
      header: "Advertiser",
      enableSorting: false,
      cell: ({ getValue }) => <Typography length={20}>{getValue()}</Typography>,
    }),
    columnHelper.accessor("advertiserId", {
      header: "Advertiser ID",
      enableSorting: true,
      cell: ({ getValue }) => (
        <Chip label={getValue()} intent="neutral" size="small" />
      ),
    }),
    columnHelper.accessor("status", {
      header: "Status",
      enableSorting: true,
      cell: ({ getValue, row }) => (
        <Chip
          label={toTitleCase(getValue() ?? "")}
          intent={getStatusChipIntent(getValue(), !!row.original.isLive)}
          size="small"
        />
      ),
    }),
    columnHelper.display({
      header: "Time Elapsed",
      enableSorting: false,
      cell: ({ row }) => {
        const { completed, difference, diffType } = getCompletedRemainingDays({
          startDate: row.original.startDate,
          endDate: row.original.endDate,
        });
        return (
          <DataTracker
            startValue={Math.max(completed, 0)}
            endValue={difference}
            postText={diffType}
          />
        );
      },
    }),
    columnHelper.display({
      header: "Ad Spend / Total Budget",
      enableSorting: false,
      cell: ({ row }) => (
        <DataTracker
          startValue={row.original?.adSpent}
          endValue={row.original?.totalBudget}
          tooltipProps={{
            isVisible: ({ percentage }) => percentage >= 80,
            title: "80% or more of the budget is consumed",
            type: "warning",
          }}
          valueFormatter={(value) =>
            `$${formatNumberWithSuffix(value as number, 2)}`
          }
        />
      ),
    }),
    columnHelper.accessor("ownerName", {
      header: "Owner",
      enableSorting: false,
      cell: ({ getValue }) => <Typography length={20}>{getValue()}</Typography>,
    }),
    columnHelper.accessor("ownerRoleType", {
      header: "Owner Role",
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography>{toTitleCase(getValue())}</Typography>
      ),
    }),
    columnHelper.accessor("type", {
      header: "Ad Item Type",
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography>{toTitleCase(getValue())}</Typography>
      ),
    }),
    columnHelper.accessor("walletName", {
      header: "Wallet Name",
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography length={30}>{getValue() ?? "--"}</Typography>
      ),
    }),
  );

  if (isSharedWalletEnabled) {
    columns.push(
      columnHelper.accessor("sharedWalletName", {
        header: "Shared Wallet Name",
        enableSorting: false,
        cell: ({ getValue }) => (
          <Typography length={30}>{getValue() ?? "--"}</Typography>
        ),
      }),
    );
  }

  columns.push(
    columnHelper.accessor("goalType", {
      header: "Bidding Strategy",
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography>{GOAL_OPTIONS[getValue() as GoalType].label}</Typography>
      ),
    }),
    columnHelper.accessor("maxBidAmount", {
      header: () => <RoundingTooltip>Max Bid Amount</RoundingTooltip>,
      enableSorting: false,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} showTooltip fallback="--" />
      ),
    }),
    columnHelper.accessor("goalTarget", {
      header: () => <RoundingTooltip>Goal Target</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} showTooltip fallback="--" />
      ),
    }),
    columnHelper.accessor("adSize", {
      header: "Creative Size",
      enableSorting: false,
      cell: ({ row }) => (
        <TableMoreItem
          options={
            row.original.adSize?.map((item) => ({
              label:
                row.original.type !== AdItemType.Display
                  ? (AD_ITEM_SIZE as any)[row.original.type as any]
                  : item,
            })) ?? []
          }
        />
      ),
    }),
    columnHelper.accessor("priority", {
      enableSorting: true,
      header: "Priority",
      cell: ({ getValue }) => (
        <Typography>{AD_PRIORITY[Math.max(0, getValue() - 1)]}</Typography>
      ),
    }),
    columnHelper.accessor("totalBudget", {
      header: () => <RoundingTooltip>Total Budget</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue, row }) => (
        <ItemWithWarning
          label={<NumericHelper value={getValue()} showTooltip />}
          warning={getBudgetConsumptionWarning(row.original)}
        />
      ),
    }),
    columnHelper.accessor("adSpent", {
      header: () => <RoundingTooltip>Ad Spend</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} showTooltip fallback="--" />
      ),
    }),
    columnHelper.accessor("startDate", {
      header: "Start Date",
      enableSorting: true,
      cell: ({ getValue }) => (
        <DateTime
          date={getValue()}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
        />
      ),
    }),
    columnHelper.accessor("endDate", {
      header: "End Date",
      enableSorting: true,
      cell: ({ getValue }) => (
        <DateTime
          date={getValue()}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          roundOff
        />
      ),
    }),
    columnHelper.accessor("impressions", {
      header: "Impressions",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} mode="none" showTooltip />
      ),
    }),
    columnHelper.accessor("clicks", {
      header: "Clicks",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} mode="none" showTooltip />
      ),
    }),
    columnHelper.accessor("ctr", {
      header: () => <RoundingTooltip>CTR</RoundingTooltip>,
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} mode="percentage" showTooltip />
      ),
    }),
  );

  if (!isAdvertiser) {
    columns.push(
      columnHelper.accessor("cpm", {
        header: () => <RoundingTooltip>Avg CPM</RoundingTooltip>,
        cell: ({ getValue }) => (
          <NumericHelper value={getValue()} showTooltip fallback="--" />
        ),
      }),
    );
  }
  columns.push(
    columnHelper.accessor("cpc", {
      header: () => <RoundingTooltip>Avg CPC</RoundingTooltip>,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} showTooltip fallback="--" />
      ),
    }),
  );
  columns.push(
    columnHelper.accessor("adRevenue", {
      header: () => <RoundingTooltip>Revenue</RoundingTooltip>,
      cell: ({ getValue }) => (
        <NumericHelper
          value={getValue()}
          showTooltip
          fallback="--"
          mode="currency"
        />
      ),
    }),
    columnHelper.accessor("roas", {
      header: () => <RoundingTooltip>ROAS</RoundingTooltip>,
      cell: ({ getValue }) => (
        <NumericHelper
          value={getValue()}
          showTooltip
          mode="none"
          fallback="--"
        />
      ),
    }),
    columnHelper.display({
      id: "options",
      header: "Options",
      enableSorting: false,
      cell: ({ row: { original: row } }) => {
        const options = getAdItemOptions(row, {
          onDuplicateClick,
          onEditClick,
          onStatusClick,
          onSuspendClick,
          onViewClick,
          hasEditPermission,
          isAdvertiser,
        });
        return <MoreMenu options={options} />;
      },
    }),
  );
  return columns;
};

type TGetArchivedCampaignColumns = {
  hasEditPermission?: boolean;
  onDuplicateClick: (campaign: Campaign) => void;
  isAdvertiser?: boolean;
};

export const getArchivedCampaignColumns = (
  options: TGetArchivedCampaignColumns,
) => {
  const { onDuplicateClick, hasEditPermission, isAdvertiser } = options;
  const columnHelper = createColumnHelper<Campaign>();
  const columns: ColumnDef<Campaign, any>[] = [];
  columns.push(
    columnHelper.accessor("name", {
      header: "Name",
      cell: ({ getValue, row }) => (
        <LabelToolTip
          url={`${ROUTES.CAMPAIGN.BASE}/${row.original.id}`}
          label={getValue()}
          trimLength={20}
        />
      ),
    }),
    columnHelper.accessor("id", {
      header: "Campaign ID",
      cell: ({ getValue }) => (
        <Chip label={getValue()} intent="neutral" size="small" />
      ),
    }),
    columnHelper.accessor("advertiserName", {
      header: "Advertiser",
      enableSorting: false,
      cell: ({ getValue }) => <Typography length={20}>{getValue()}</Typography>,
    }),
    columnHelper.accessor("advertiserId", {
      header: "Advertiser ID",
      cell: ({ getValue }) => (
        <Chip label={getValue()} intent="neutral" size="small" />
      ),
    }),
    columnHelper.accessor("status", {
      header: "Status",
      cell: ({ getValue, row }) => (
        <Chip
          label={toTitleCase(getValue() ?? "")}
          intent={getStatusChipIntent(getValue(), !!row.original.isLive)}
          size="small"
        />
      ),
    }),
    columnHelper.accessor("owner", {
      header: "Owner",
      enableSorting: false,
      cell: ({ getValue }) => <Typography length={20}>{getValue()}</Typography>,
    }),
    columnHelper.accessor("ownerRoleType", {
      header: "Owner Role",
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography>{toTitleCase(getValue())}</Typography>
      ),
    }),
    columnHelper.accessor("budgetSpent", {
      header: () => <RoundingTooltip>Ad Spend</RoundingTooltip>,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} showTooltip fallback="--" />
      ),
    }),
    columnHelper.accessor("startDate", {
      header: "Start Date",
      cell: ({ getValue }) => (
        <DateTime
          date={getValue()}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
        />
      ),
    }),
    columnHelper.accessor("endDate", {
      header: "End Date",
      cell: ({ getValue }) => (
        <DateTime
          date={getValue()}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          roundOff
        />
      ),
    }),
    columnHelper.accessor("revenue", {
      header: () => <RoundingTooltip>Revenue</RoundingTooltip>,
      cell: ({ getValue }) => (
        <NumericHelper
          value={getValue()}
          showTooltip
          fallback="--"
          mode="currency"
        />
      ),
    }),
    columnHelper.accessor("roas", {
      header: () => <RoundingTooltip>ROAS</RoundingTooltip>,
      cell: ({ getValue }) => (
        <NumericHelper
          value={getValue()}
          showTooltip
          mode="none"
          fallback="--"
        />
      ),
    }),
    columnHelper.accessor("cpm", {
      header: () => <RoundingTooltip>CPM</RoundingTooltip>,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} showTooltip fallback="--" />
      ),
    }),
    columnHelper.accessor("cpc", {
      header: () => <RoundingTooltip>CPC</RoundingTooltip>,
      cell: ({ getValue }) => (
        <NumericHelper value={getValue()} showTooltip fallback="--" />
      ),
    }),
    columnHelper.display({
      id: "options",
      header: "Options",
      enableSorting: false,
      cell: ({ row: { original: row } }) => {
        const options: any[] = [];

        if (hasEditPermission && isCampaignActionAllowed(row, isAdvertiser)) {
          options.push({
            label: "Duplicate Campaign",
            onClick: () => onDuplicateClick(row),
          });
        }

        return <MoreMenu options={options} />;
      },
    }),
  );

  return columns;
};
