import React, { useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, CartesianGrid, LabelList } from 'recharts';
import { Tooltip } from 'shyftlabs-dsl';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';

interface ChartData {
  name: string;
  value: number;
}

interface KeywordCategoryChartProps {
  data: ChartData[];
  height?: number;
  barSize?: number;
  isLoading?: boolean;
  isCategoryType?: boolean;
}

const colors = [
  '#E8D3F9', // Light purple
  '#FFD8AE', // Light orange
  '#DBF4A2', // Light green
  '#BEDAFA', // Light blue
  '#FFEAA5', // Light yellow
  '#E8D3F9', // Repeat for 6th item
];

const getColor = (index: number): string => {
  return colors[index % colors.length];
};

const CustomLabel = (props: any) => {
  const { x, y, value } = props;
  const trimText = (text: string) => {
    if (text.length > 60) {
      return text.substring(0, 60) + '...';
    }
    return text;
  };

  return (
    <g>
      <Tooltip title={value}>
        <text
          x={x}
          y={y - 5}
          fill="#333333"
          textAnchor="start"
          dominantBaseline="central"
          fontSize="12px"
          style={{ fontWeight: 400 }}
        >
          {trimText(value)}
        </text>
      </Tooltip>
    </g>
  );
};

const KeywordCategoryChart: React.FC<KeywordCategoryChartProps> = ({
  data,
  barSize = 32,
  isLoading = false,
  isCategoryType,
}) => {
  if (!data || (data.length === 0 && !isLoading)) {
    return (
      <div style={{ marginBottom: '24px' }}>
        <NoDataPlaceholder title="No Record(s) Found" description="There is no record(s) found." />
      </div>
    );
  }

  const chartData = useMemo(() => {
    return data.map(item => ({
      ...item,
      percentage: item.value,
    }));
  }, [data]);

  return (
    <div style={{ width: '100%', position: 'relative' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '0 20px',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            fontSize: '14px',
            fontWeight: 500,
            color: '#333',
          }}
        >
          Top 5 {isCategoryType ? 'Categories' : 'Keywords'}
        </div>
        <div
          style={{
            fontSize: '14px',
            fontWeight: 500,
            color: '#333',
          }}
        >
          Share of impressions
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: data.length * (barSize + 40) + 40,
        }}
      >
        <div style={{ flex: 1 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ left: 20, right: 20, top: 40, bottom: 20 }}
              barSize={32}
              barGap={24}
            >
              <CartesianGrid horizontal={false} stroke="#E5E5E5" strokeDasharray="3 3" />
              <XAxis type="number" axisLine={false} tickLine={false} tick={false} domain={[0, 100]} />
              <YAxis hide type="category" dataKey="name" />
              <Bar dataKey="percentage" radius={[0, 4, 4, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={entry.name} fill={getColor(index)} />
                ))}
                <LabelList dataKey="name" position="top" content={<CustomLabel />} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div
          style={{
            width: '60px',
            paddingTop: '20px',
            paddingBottom: '20px',
            display: 'grid',
            gridTemplateRows: `repeat(${data.length}, ${barSize}px)`,
            gap: '35px',
            alignContent: 'start',
          }}
        >
          {chartData.map(item => (
            <div
              key={item.name}
              style={{
                fontSize: '14px',
                color: '#333',
                height: `${barSize}px`,
                display: 'flex',
                marginTop: '20px',
                alignItems: 'center',
              }}
            >
              {`${item.percentage}%`}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default KeywordCategoryChart;
