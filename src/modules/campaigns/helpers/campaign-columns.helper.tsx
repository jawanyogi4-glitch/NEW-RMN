import {
  Badge,
  carterColors,
  Chip,
  ColumnDef,
  createColumnHelper,
  HyperLink,
  NumericDisplay,
  Typography,
} from "carter-dsl";
import { AdItem, AdItemType, Campaign, GoalType, StatusType } from "types";
import ROUTES from "@/common/routes";
import { RoundingTooltip } from "@/components/tooltip";
import {
  formatNumberWithSuffix,
  getBudgetConsumptionWarning,
  getCompletedRemainingDays,
  isCampaignActionAllowed,
  toTitleCase,
} from "@/common/helpers";
import DataTracker from "@/components/data-grid/data-tracker/data-tracker.component";
import ItemWithWarning from "@/components/item-with-warning/item-with-warning.component";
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
        <HyperLink
          href={`${ROUTES.CAMPAIGN.BASE}/${row.original.id}`}
          variant="body-medium"
          length={20}
        >
          {getValue()}
        </HyperLink>
      ),
    }),
    columnHelper.accessor("id", {
      enableSorting: true,
      header: "Campaign ID",
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
    }),
    columnHelper.accessor("advertiserName", {
      header: "Advertiser",
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={20}>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor("advertiserId", {
      header: "Advertiser ID",
      enableSorting: true,
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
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
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={20}>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor("ownerRoleType", {
      header: "Owner Role",
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium">{toTitleCase(getValue())}</Typography>
      ),
    }),
    columnHelper.accessor("totalBudget", {
      header: "Total Budget",
      enableSorting: true,
      cell: ({ getValue, row }) => (
        <ItemWithWarning
          label={
            <NumericDisplay
              value={getValue()}
              fallback="--"
              trimTo={2}
              showTooltip
              variant="body-medium"
            />
          }
          warning={getBudgetConsumptionWarning(row.original)}
        />
      ),
    }),
    columnHelper.accessor("budgetSpent", {
      header: "Ad Spend",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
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
        <NumericDisplay
          value={getValue()}
          fallback="--"
          mode="none"
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.accessor("totalCurrentClicks", {
      header: "Clicks",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          mode="none"
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.accessor("ctr", {
      header: "CTR",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          mode="percentage"
          showTooltip
          variant="body-medium"
        />
      ),
    }),
  );
  if (!isAdvertiser) {
    columns.push(
      columnHelper.accessor("cpm", {
        header: "Avg CPM",
        enableSorting: true,
        cell: ({ getValue }) => (
          <NumericDisplay
            value={getValue()}
            fallback="--"
            trimTo={2}
            showTooltip
            variant="body-medium"
          />
        ),
      }),
    );
  }
  columns.push(
    columnHelper.accessor("cpc", {
      header: "Avg CPC",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
      ),
    }),
  );
  columns.push(
    columnHelper.accessor("revenue", {
      header: "Revenue",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.accessor("roas", {
      header: "ROAS",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          mode="none"
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.display({
      id: "options",
      header: "Options",
      enableSorting: false,
      cell: ({ row: { original: row } }) => {
        const options: any[] = [];
        if (
          hasEditPermission &&
          ![StatusType.Completed, StatusType.Inactive].includes(
            row.status as StatusType,
          )
        ) {
          options.push({
            label: "Edit Campaign",
            onClick: () => onEditClick(row),
          });
        }
        if (isCampaignActionAllowed(row, isAdvertiser)) {
          options.push({
            label: "Duplicate Campaign",
            onClick: () => onDuplicateClick(row),
          });
        }

        if (
          hasEditPermission &&
          ![StatusType.Completed, StatusType.Inactive].includes(
            row.status as StatusType,
          )
        ) {
          options.push(
            row.status === StatusType.Paused
              ? {
                  label: "Resume Campaign",
                  onClick: () => onStatusClick(row),
                }
              : {
                  label: "Pause Campaign",
                  onClick: () => onStatusClick(row),
                },
          );
        }

        if (
          hasEditPermission &&
          ![StatusType.Completed, StatusType.Inactive].includes(
            row.status as StatusType,
          )
        ) {
          options.push({
            label: "Suspend Campaign",
            onClick: () => onSuspendClick(row),
          });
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
        <HyperLink
          href={`${ROUTES.AD_ITEM.BASE}/${row.original.id}`}
          variant="body-medium"
          length={20}
        >
          {row.original.name as string}
        </HyperLink>
      ),
    }),
    columnHelper.accessor("id", {
      header: "Ad Item ID",
      enableSorting: true,
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
    }),
    columnHelper.accessor("campaignName", {
      header: "Campaign Name",
      enableSorting: false,
      cell: ({ row }) => (
        <HyperLink
          href={`${ROUTES.CAMPAIGN.BASE}/${row.original.campaignId}`}
          variant="body-medium"
          length={20}
        >
          {row.original.campaignName as string}
        </HyperLink>
      ),
    }),
    columnHelper.accessor("campaignId", {
      header: "Campaign ID",
      enableSorting: true,
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
    }),
    columnHelper.accessor("advertiserName", {
      header: "Advertiser",
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={20}>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor("advertiserId", {
      header: "Advertiser ID",
      enableSorting: true,
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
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
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={20}>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor("ownerRoleType", {
      header: "Owner Role",
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium">{toTitleCase(getValue())}</Typography>
      ),
    }),
    columnHelper.accessor("type", {
      header: "Ad Item Type",
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography variant="body-medium">{toTitleCase(getValue())}</Typography>
      ),
    }),
    columnHelper.accessor("walletName", {
      header: "Wallet Name",
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={30}>
          {getValue() ?? "--"}
        </Typography>
      ),
    }),
  );

  if (isSharedWalletEnabled) {
    columns.push(
      columnHelper.accessor("sharedWalletName", {
        header: "Shared Wallet Name",
        enableSorting: false,
        cell: ({ getValue }) => (
          <Typography variant="body-medium" length={30}>
            {getValue() ?? "--"}
          </Typography>
        ),
      }),
    );
  }

  columns.push(
    columnHelper.accessor("goalType", {
      header: "Bidding Strategy",
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography variant="body-medium">
          {GOAL_OPTIONS[getValue() as GoalType].label}
        </Typography>
      ),
    }),
    columnHelper.accessor("maxBidAmount", {
      header: "Max Bid Amount",
      enableSorting: false,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.accessor("goalTarget", {
      header: "Goal Target",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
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
        <Typography variant="body-medium">
          {AD_PRIORITY[Math.max(0, getValue() - 1)]}
        </Typography>
      ),
    }),
    columnHelper.accessor("totalBudget", {
      header: "Total Budget",
      enableSorting: true,
      cell: ({ getValue, row }) => (
        <ItemWithWarning
          label={
            <NumericDisplay
              value={getValue()}
              fallback="--"
              trimTo={2}
              showTooltip
              variant="body-medium"
            />
          }
          warning={getBudgetConsumptionWarning(row.original)}
        />
      ),
    }),
    columnHelper.accessor("adSpent", {
      header: "Ad Spend",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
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
        <NumericDisplay
          value={getValue()}
          fallback="--"
          mode="none"
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.accessor("clicks", {
      header: "Clicks",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          mode="none"
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.accessor("ctr", {
      header: "CTR",
      enableSorting: true,
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          mode="percentage"
          showTooltip
          variant="body-medium"
        />
      ),
    }),
  );

  if (!isAdvertiser) {
    columns.push(
      columnHelper.accessor("cpm", {
        header: "Avg CPM",
        cell: ({ getValue }) => (
          <NumericDisplay
            value={getValue()}
            fallback="--"
            trimTo={2}
            showTooltip
            variant="body-medium"
          />
        ),
      }),
    );
  }
  columns.push(
    columnHelper.accessor("cpc", {
      header: "Avg CPC",
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
      ),
    }),
  );
  columns.push(
    columnHelper.accessor("adRevenue", {
      header: "Revenue",
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.accessor("roas", {
      header: "ROAS",
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          mode="none"
          showTooltip
          variant="body-medium"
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
        <HyperLink
          href={`${ROUTES.CAMPAIGN.BASE}/${row.original.id}`}
          variant="body-medium"
          length={20}
        >
          {getValue()}
        </HyperLink>
      ),
    }),
    columnHelper.accessor("id", {
      header: "Campaign ID",
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
    }),
    columnHelper.accessor("advertiserName", {
      header: "Advertiser",
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={20}>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor("advertiserId", {
      header: "Advertiser ID",
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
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
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={20}>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor("ownerRoleType", {
      header: "Owner Role",
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium">{toTitleCase(getValue())}</Typography>
      ),
    }),
    columnHelper.accessor("budgetSpent", {
      header: "Ad Spend",
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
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
      header: "Revenue",
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.accessor("roas", {
      header: "ROAS",
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          mode="none"
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.accessor("cpm", {
      header: "CPM",
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
      ),
    }),
    columnHelper.accessor("cpc", {
      header: "CPC",
      cell: ({ getValue }) => (
        <NumericDisplay
          value={getValue()}
          fallback="--"
          trimTo={2}
          showTooltip
          variant="body-medium"
        />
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
