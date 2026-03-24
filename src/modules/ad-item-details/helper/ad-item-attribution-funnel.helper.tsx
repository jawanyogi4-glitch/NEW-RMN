import { AdItemAttributionInsights } from 'types';
import { carterColors } from 'shyftlabs-dsl';

type TAdItemAttributionFunnelHelper = {
  insights: AdItemAttributionInsights;
};

type ChartData = {
  nodes: { id: string }[];
  links: { source: string; target: string; value: number }[];
};

type nodeData = { id: string };
type linkData = { source: { id: string }; target: { id: string }; value: number };

export const nodeColors = [
  carterColors['brand-500'], // Impressions
  carterColors['yellow-700'], // Clicks
  carterColors['green-700'], // Conversions
  carterColors['red-700'], // Non Conversions
];
export const linkColors = [
  carterColors['orange-700'],
  carterColors['green-700'],
  carterColors['red-700'],
  carterColors['green-700'],
  carterColors['red-700'],
];
export const useAdItemAttributionFunnelHelper = (options: TAdItemAttributionFunnelHelper) => {
  const { insights } = options;
  const chartData: ChartData = {
    nodes: [{ id: 'Impression' }, { id: 'Clicks' }, { id: 'Conversion' }, { id: 'Non-Conversion' }],
    links: [
      // From Impression to Clicks (CTR)
      {
        source: 'Impression',
        target: 'Clicks',
        value: insights.totalClicks,
      },
      // From Impression directly to Conversion (view-through conversions)
      {
        source: 'Impression',
        target: 'Conversion',
        value: insights.convertedImpressions,
      },
      // From Clicks to Conversion (click-through conversions)
      {
        source: 'Clicks',
        target: 'Conversion',
        value: insights.convertedClicks,
      },
    ],
  };

  const getNodeTooltip = (node: nodeData) => {
    if (node.id === 'Impression') {
      return `Impressions: ${insights.totalImpressions}`;
    } else if (node.id === 'Clicks') {
      return `Total Clicks: ${insights.totalClicks}`;
    } else if (node.id === 'Conversion') {
      return `Conversions: ${insights.convertedImpressions + insights.convertedClicks}`;
    }
    return '';
  };

  const getLinkTooltip = (link: linkData) => {
    if (link.source.id === 'Impression' && link.target.id === 'Clicks') {
      return `Clicks: ${link.value}`;
    } else if (link.source.id === 'Impression' && link.target.id === 'Conversion') {
      return `Direct Conversions: ${link.value}\nUsers who saw and convert`;
    } else if (link.source.id === 'Clicks' && link.target.id === 'Conversion') {
      return `Click Conversions: ${link.value}\nUsers who clicked and converted`;
    }
    return '';
  };

  const getNodeText = (node: any) => {
    if (node.id === 'Conversion') {
      return (
        <>
          <tspan x={node.x0 + (node.x1 - node.x0) / 2} dy="0">
            CONVERSIONS
          </tspan>
          <tspan x={node.x0 + (node.x1 - node.x0) / 2} dy="14">
            ({insights.convertedPercentage}%)
          </tspan>
          <tspan x={node.x0 + (node.x1 - node.x0) / 2} dy="14">
            DIRECT-{insights.convertedImpressions}, CLICKS-{insights.convertedClicks}
          </tspan>
        </>
      );
    } else if (node.id === 'Impression') {
      return (
        <tspan x={node.x0 + (node.x1 - node.x0) / 2} dy="0">
          {node.id} - {insights.totalImpressions}
        </tspan>
      );
    } else {
      return (
        <tspan x={node.x0 + (node.x1 - node.x0) / 2} dy="0">
          {node.id} - {node.value}
        </tspan>
      );
    }
  };

  return {
    chartData,
    getNodeTooltip,
    getLinkTooltip,
    getNodeText,
  };
};
