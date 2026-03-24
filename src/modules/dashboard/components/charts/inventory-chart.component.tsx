import React from 'react';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import useDateParser from '@/common/hooks/data-parser.hook';
import { SelectList } from '@/types/common';
import { useDashboardContext } from '../../context/dashboard.context';
import { InventoryPerformanceHelper } from '../../helper/inventory-performance.helper';

type InventoryChartProps = {
  data: {
    name: string;
    All: number;
    Display: number;
    Product: number;
    Native: number;
    amt: number;
  }[];
  activeInventory?: Array<SelectList>;
};

const InventoryChart: React.FC<InventoryChartProps> = ({ data, activeInventory }) => {
  const { dates } = useDashboardContext();
  const { getParsedDate } = useDateParser();

  const isDifferentYear = DateTimeParser(dates.endDate).get('year') !== DateTimeParser(dates.startDate).get('year');
  const availableLines = InventoryPerformanceHelper.getLegends(activeInventory);

  return (
    <ResponsiveContainer height={260}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="timestamp"
          tickMargin={16}
          tickFormatter={val => {
            return getParsedDate(val, isDifferentYear ? DATE_FORMAT.MMM_DD_YYYY : 'MMM DD');
          }}
        />
        <YAxis domain={[0, (dataMax: any) => Math.max(dataMax, 1)]} tickMargin={12} />
        <Tooltip labelFormatter={label => getParsedDate(label, isDifferentYear ? DATE_FORMAT.MMM_DD_YYYY : 'MMM DD')} />
        {availableLines.map(item => (
          <Line
            key={item.key}
            type="monotone"
            dataKey={item.key}
            name={item.title}
            stroke={item.color}
            strokeWidth={2}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
};

export default InventoryChart;
