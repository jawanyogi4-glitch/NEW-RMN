import { useMemo, useState } from "react";
import useSWR from "swr";
import { carterColors, CarterLineChart, Typography } from "shyftlabs-dsl";
import DashboardService from "@/services/dashboard/dashboard.service";
import DateTimeParser, { DateTimeType } from "@/lib/date-time-parser";
import { Skeleton } from "@/lib/material-ui";
import { DATE_FORMAT } from "@/common/constants";
import { formatNumber, numericHelper } from "@/common/helpers";
import useDateParser from "@/common/hooks/data-parser.hook";
import { SelectList } from "@/types/common";
import useUser from "@/contexts/user-data/user-data.hook";
import CampaignService from "@/services/campaign/campaign.service";
import AdvertiserDropdown from "@/components/dropdowns/advertiser-dropdown.component";
import ParentCompanyDropdown from "@/components/dropdowns/parent-company-dropdown.component";
import styles from "../../styles/components/widgets/network-performance.module.scss";
import PerformanceCard from "../common/performance-card.component";
import { NetworkPerformanceHelper } from "../../helper/network-performance.helper";
import GraphLegend from "../common/graph-legend.component";

interface INetworkPerformance {
  isCampaignPerformance?: boolean;
  title?: string;
  dates: Record<"startDate" | "endDate", DateTimeType>;
}

const NetworkPerformance: React.FC<INetworkPerformance> = (props) => {
  const { isCampaignPerformance, title = "Network Performance", dates } = props;
  const { getParsedDate } = useDateParser();
  const { isPublisher } = useUser();
  const dashboardService = useMemo(() => new DashboardService(), []);
  const campaignService = useMemo(() => new CampaignService(), []);

  const [activeNetworkFilter, setActiveNetworkFilter] =
    useState<keyof typeof NetworkPerformanceHelper.PerformanceTitle>(
      "overallAdSpend",
    );

  const [parentValue, setParentValue] = useState<SelectList | null>(null);
  const [advertiserList, setAdvertiserList] = useState<Array<SelectList>>([]);

  const previousDifference =
    DateTimeParser(dates.endDate).diff(
      DateTimeParser(dates.startDate),
      "days",
    ) + 1;

  const {
    data: networkPerformance,
    isLoading,
    isValidating,
  } = useSWR(
    {
      key: "network-performance",
      ...dates,
      isCampaignPerformance,
      advertiserList,
    },
    (payload) => {
      return !payload.isCampaignPerformance
        ? dashboardService.getNetworkPerformance(
            {
              filters: {
                dashboardFromDate: payload.startDate?.format(
                  DATE_FORMAT.DEFAULT,
                ),
                dashboardToDate: payload.endDate?.format(DATE_FORMAT.DEFAULT),
                advertiserIds: payload.advertiserList?.length
                  ? payload.advertiserList.map((item) => item.value as string)
                  : undefined,
              },
            },
            { silent: true },
          )
        : undefined;
    },
  );

  const {
    data: campaignPerformance,
    isLoading: isLoadingCampaign,
    isValidating: isValidatingCampaign,
  } = useSWR(
    {
      key: "campaign-performance",
      ...dates,
      advertiserList,
      isCampaignPerformance,
    },
    (payload) => {
      if (payload.isCampaignPerformance) {
        return campaignService.getCampaignPerformance(
          {
            filters: {
              advertiserIds: payload.advertiserList?.length
                ? payload.advertiserList?.map((item) => Number(item.value))
                : undefined,
            },
          },
          { silent: true },
        );
      }
      return undefined;
    },
  );

  const isLoadingPerformance =
    isLoading || isValidating || isLoadingCampaign || isValidatingCampaign;

  const performance = isCampaignPerformance
    ? campaignPerformance?.campaignsPerformance
    : networkPerformance?.dashboardNetworkPerformance;

  const performanceCards = NetworkPerformanceHelper.getPerformanceCards(
    performance,
    {
      isCampaignPerformance,
      isLoading,
    },
  );

  const performanceChart = NetworkPerformanceHelper.getPerformanceChart(
    performance,
    {
      activeFilter: activeNetworkFilter,
      date: dates,
      getParsedDate,
    },
  );

  const YAxisDomain =
    NetworkPerformanceHelper.getYAxisDifference(performanceChart);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div>
          <Typography
            variant="body-large-semibold"
            color={carterColors["text-900"]}
          >
            {title}
          </Typography>
          <Typography variant="caption-medium" color={carterColors["text-700"]}>
            Daily trend over Last 30 days · click a metric above to switch
          </Typography>
        </div>
        {isPublisher && !isCampaignPerformance && (
          <div className={styles.filters_container}>
            <ParentCompanyDropdown
              hideIcon
              mode="single"
              initialValue={parentValue || undefined}
              onChange={(value: any, advertiserMappings: any) => {
                setAdvertiserList(advertiserMappings);
                setParentValue(value);
              }}
              testId="dashboard-parent-dropdown"
            />
            <AdvertiserDropdown
              hideIcon
              mode="multiple"
              initialValue={advertiserList}
              parentCompanyId={parentValue?.value}
              onChange={(value) => {
                setAdvertiserList(value);
              }}
              testId="campaign-advertiser-dropdown"
            />
          </div>
        )}
      </div>
      <div className={styles.cards_container}>
        {performanceCards.map(({ key, ...item }) => (
          <PerformanceCard
            {...item}
            key={key}
            cardKey={key}
            loading={isLoadingPerformance}
            active={key === activeNetworkFilter}
            onClick={() => setActiveNetworkFilter(key)}
          />
        ))}
      </div>
      <div className={styles.info_container}>
        <div>
          <Typography
            variant="body-large-semibold"
            color={carterColors["text-900"]}
          >
            {NetworkPerformanceHelper.PerformanceTitle[activeNetworkFilter]}
          </Typography>
          <Typography variant="caption-medium" color={carterColors["text-700"]}>
            Daily trend over Last 30 days · click a metric above to switch
          </Typography>
        </div>
      </div>
      {isLoadingPerformance ? (
        <Skeleton variant="rectangular" animation="wave" height={273} />
      ) : (
        <>
          <CarterLineChart
            data={performanceChart}
            lines={NetworkPerformanceHelper.PerformanceChartLines}
            height={273}
            tooltipFormatter={(value, _name, props) => {
              const dayDifference =
                props.dataKey === "pv" ? previousDifference : 0;
              const labelValue = DateTimeParser.utc(props.payload.timestamp)
                .subtract(dayDifference, "days")
                .format("MMM DD, YYYY");
              return [formatNumber(value), labelValue];
            }}
            tooltipLabelFormatter={() =>
              NetworkPerformanceHelper.PerformanceTitle[activeNetworkFilter]
            }
            numericHelper={numericHelper}
            yAxisDomain={[YAxisDomain.extraMinItem, YAxisDomain.extraMaxItem]}
          />
          <div className={styles.bottom_legends_container}>
            <div className={styles.legend_item}>
              <span className={styles.dot_icon} />
              <Typography color={carterColors["text-900"]} fontSize="xs">
                This Period
              </Typography>
            </div>
            <div className={styles.legend_item}>
              <span className={styles.dashed_icon} />
              <Typography color={carterColors["text-700"]} fontSize="xs">
                Previous Period
              </Typography>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NetworkPerformance;
