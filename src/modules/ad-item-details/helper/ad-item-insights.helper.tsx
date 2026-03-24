import { AdSpendInsightsResponse, DailyMetric } from 'types';
import { carterColors } from 'shyftlabs-dsl';
import { Sector } from 'recharts';
import { capitalize } from '@mui/material';
import { DATE_FORMAT } from '@/common/constants';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';

// Ad Item Spend helper
export const spendChartLines = [
  {
    dataKey: 'actualSpend',
    color: carterColors['brand-300'],
  },
  {
    dataKey: 'forecastSpend',
    color: carterColors['green-500'],
    strokeDasharray: '5 5',
  },
];
export const spendChartTitle = {
  actualSpend: 'Actual Spend',
  forecastSpend: 'Spend Forecast',
};

export const getSpendInsightsGraphData = (
  slot: { startDate: DateTimeType; endDate: DateTimeType },
  values: AdSpendInsightsResponse[],
) => {
  const startDate = slot.startDate.clone();
  const endDate = slot.endDate.clone();
  const finalResult: any[] = [];
  const resMap: Map<string, DailyMetric[]> = new Map();
  const transformed = ['actualSpend', 'forecastSpend'].map(key => ({
    key,
    value: values.map((item: any) => ({
      value: item[key],
      timestamp: item.date,
    })),
  }));

  if (transformed) {
    transformed.forEach(entry => {
      resMap.set(entry.key, entry.value);
    });
  }
  const actualSpend = resMap.get('actualSpend');
  const forecastSpend = resMap.get('forecastSpend');
  while (startDate.isSameOrBefore(endDate)) {
    const someObj: {
      forecastSpend: number | null;
      timestamp: string;
      actualSpend: number | null;
    } = { forecastSpend: null, timestamp: DateTimeParser(startDate).format(DATE_FORMAT.MMM_DD), actualSpend: null };

    if (forecastSpend?.length) {
      const forecastSpendStamp = forecastSpend.find(
        item => DateTimeParser(item.timestamp).format(DATE_FORMAT.MMM_DD) === someObj.timestamp,
      );
      if (forecastSpendStamp?.value) {
        someObj.forecastSpend = Number(forecastSpendStamp.value);
      }
    }
    if (actualSpend?.length) {
      const actualSpendStamp = actualSpend.find(
        item => DateTimeParser(item.timestamp).format(DATE_FORMAT.MMM_DD) === someObj.timestamp,
      );
      if (actualSpendStamp?.value) {
        someObj.actualSpend = Number(actualSpendStamp.value);
      }
    }
    finalResult.push(someObj);
    startDate.add(1, 'day');
  }
  return finalResult;
};
// Peak Engagement helper
export const peakEngagementEnum = [
  {
    label: 'Hourly',
  },
  {
    label: 'Weekly',
  },
];
// labels only at specific hours
export const engagementHourIntervals: Record<number, string> = {
  0: '12 AM',
  3: '3 AM',
  6: '6 AM',
  9: '9 AM',
  12: '12 PM',
  15: '3 PM',
  18: '6 PM',
  21: '9 PM',
};
export const engagementTooltipIntervals: Record<number, string> = Object.fromEntries(
  Array.from({ length: 24 }, (_, i) => {
    const hour = i % 12 === 0 ? 12 : i % 12;
    const suffix = i < 12 ? 'AM' : 'PM';
    return [i, `${hour} ${suffix}`];
  }),
);

export const getPeakEngagementConfig = (toggleButton: 'hourlyInsights' | 'weeklyInsights') => {
  const allowedHours = Object.keys(engagementHourIntervals).map(Number);
  return {
    polarAngles: toggleButton === 'hourlyInsights' ? allowedHours.map(angle => (angle * 360) / 24) : undefined,

    formatTick: (value: string | number) =>
      toggleButton === 'hourlyInsights' ? engagementHourIntervals[value as number] : String(value).substring(0, 3),
  };
};

// Device distribution helper
export const deviceDistributionEnum = [
  {
    label: 'Devices',
  },
  {
    label: 'OS',
  },
];
type renderActiveShapeProps = {
  cx: number;
  cy: number;
  midAngle: number;
  innerRadius: number;
  outerRadius: number;
  fill: string;
  payload: any;
  name: string;
  startAngle: any;
  endAngle: any;
  value: number;
};
export const renderCustomizedLabel = (props: renderActiveShapeProps) => {
  const { cx, cy, midAngle, innerRadius, outerRadius, payload } = props;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-(midAngle ?? 0) * RADIAN);
  const y = cy + radius * Math.sin(-(midAngle ?? 0) * RADIAN);
  return (
    <g>
      <text
        x={x}
        y={y}
        dy={5}
        textAnchor={'middle'}
        fill={carterColors['text-900']}
        fontSize={14}
        fontWeight={500}
        pointerEvents="none"
      >
        {`${payload.share}%`}
      </text>
    </g>
  );
};

export const renderActiveShape = (props: renderActiveShapeProps) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload } = props;

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />

      {/* Text in center on hover */}
      <text x={cx} y={cy} dy={5} textAnchor="middle" fill={carterColors['text-900']} fontSize={14} fontWeight="600">
        {capitalize(payload.name)}
      </text>
    </g>
  );
};

// Geolocation helper
export const getTopNStates = (data: any[], key: string, n: number = 5) => {
  if (!Array.isArray(data)) return [];
  return [...data]
    .sort((a, b) => Number(b[key] || 0) - Number(a[key] || 0))
    .slice(0, n);
};

export const getTotalValue = (data: any[], key: string) => {
  return data.reduce((sum, d) => sum + Number(d[key] || 0), 0);
};

export const getProgressWidth = (value: number, total: number) => {
  //progress width will create w.r.t sum of all values if greater than 100 otherwise 100 as base
  const base = total < 100 ? 100 : total;
  if (!value || value <= 0) return '0%';
  return `${(value / base) * 100}%`;
};
