import React from "react";
import { MetricCard, type MetricCardVariant } from "carter-dsl";
import { EyeIcon, Sparkles } from "@/lib/icons";

interface IPerformanceCard {
  cardKey?: string;
  title: string | React.ReactNode;
  loading?: boolean;
  value?: string | number;
  growthPercentage?: number;
  active?: boolean;
  activeClass?: string;
  onClick?: () => void;
}

const getCardBadgeConfig = (
  key?: string,
): { variant: MetricCardVariant; icon: React.ReactNode } => {
  switch (key) {
    case "overallAdSpend":
    case "adRevenue":
      return {
        variant: "brand",
        icon: (
          <span style={{ fontWeight: 700, fontSize: "13px", color: "#2238b0" }}>
            $
          </span>
        ),
      };
    case "totalImpressions":
      return {
        variant: "warning",
        icon: <EyeIcon size={14} style={{ color: "#ef6c00" }} />,
      };
    case "totalClicks":
      return {
        variant: "warning",
        icon: <Sparkles size={14} style={{ color: "#ef6c00" }} />,
      };
    case "ctr":
      return {
        variant: "success",
        icon: (
          <span style={{ fontWeight: 700, fontSize: "13px", color: "#2e7d32" }}>
            %
          </span>
        ),
      };
    default:
      return {
        variant: "info",
        icon: <span style={{ fontWeight: 700, fontSize: "13px" }}>#</span>,
      };
  }
};

const PerformanceCard: React.FC<IPerformanceCard> = (props) => {
  const {
    cardKey,
    active,
    loading,
    title,
    value,
    growthPercentage = 0,
    onClick,
  } = props;
  const { variant, icon } = getCardBadgeConfig(cardKey);

  return (
    <MetricCard
      label={title}
      value={value}
      change={`${Math.abs(growthPercentage).toFixed(2)}%`}
      trend={growthPercentage >= 0 ? "up" : "down"}
      variant={variant}
      icon={icon}
      selected={active}
      loading={loading}
      onClick={onClick}
    />
  );
};

export default PerformanceCard;
