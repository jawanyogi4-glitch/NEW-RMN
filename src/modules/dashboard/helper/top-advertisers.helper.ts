import { AdvertiserPerformance } from "types";

const pieChartPlotter = (data: AdvertiserPerformance[]) => {
  const chartData = data
    ?.sort((a, b) => (Number(a?.overallAdSpend) > Number(b?.overallAdSpend) ? -1 : 1))
    ?.map(item => ({
      value: Number(item.overallAdSpend ?? 0),
      name: item.name ?? '',
    }));
  return {
    total: data.reduce((acc, item) => {
      const sum = acc + Number(item.overallAdSpend ?? 0);
      return sum;
    }, 0),
    data: chartData,
  };
};

export const TopAdvertisersHelper = {
  pieChartPlotter,
};
