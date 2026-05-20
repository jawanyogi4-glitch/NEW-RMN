import React from 'react';
import { ButtonGroup, carterColors, NoDataPlaceholder, Typography } from 'shyftlabs-dsl';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toTitleCase } from '@/common/utils';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { getPerformanceChannelChartColor } from '@/modules/social-campaign-details/helpers/performance-tab-channel-colors.helper';
import { useDSPChannelTitle, useDSPChannelTitleResolver } from '@/common/hooks/dsp-channel-title.hook';
import styles from '../styles/targeting-performance-tab-common.module.scss';
import { impressionChartColors } from '../helper/table.helper';

interface ITargetingPerformanceTabConfiguration {
  leftTitle: string;
  crossChannelFilterOption: { label: string; value: string }[];
  impressionData: any;
  crossChannelData: any;
  handleTabChange: (value: string) => void;
  selectedCrossChannelFilter: string;
  filteringDSPChannelCode: string | undefined;
}
const getColor = (index: number): string => {
  return impressionChartColors[index % impressionChartColors.length];
};

const CommonTabComponent = ({
  leftTitle,
  crossChannelFilterOption,
  impressionData = [],
  crossChannelData = [],
  handleTabChange,
  selectedCrossChannelFilter,
  filteringDSPChannelCode,
}: ITargetingPerformanceTabConfiguration) => {
  const channelTitle = useDSPChannelTitle(filteringDSPChannelCode);
  const resolveChannelTitle = useDSPChannelTitleResolver();
  return (
    <div className={styles.tab_content}>
      <div className={styles.tab_panel}>
        <div className={styles.panel_title}>
          <div
            className={styles.panel_dot}
            style={{ background: getPerformanceChannelChartColor(filteringDSPChannelCode ?? '') }}
          />
          <Typography variant="body-bold" color={carterColors['text-900']}>
            {channelTitle ?? toTitleCase(filteringDSPChannelCode ?? '')}
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-500']}>
            — Impression share by {leftTitle}
          </Typography>
        </div>

        {impressionData?.length !== 0 ? (
          <div className={styles.pie_stats_row}>
            <ResponsiveContainer width="60%" height={300}>
              <PieChart margin={{ left: 80, right: 80, top: 20, bottom: 20 }}>
                <Pie data={impressionData || []} cx="50%" cy="50%" innerRadius={70} outerRadius={100} dataKey="weight">
                  {impressionData?.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={getColor(index)} />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(_value, name, item) => [
                    `${item.payload.weight}%`,
                    toTitleCase(String(name).replace(/_/g, ' ')),
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className={styles.stat_list}>
              {impressionData?.map((item: any, index: number) => (
                <div key={index} className={styles.stat_item}>
                  <div key={index} className={styles.stat_row}>
                    <div className={styles.stat_label}>
                      <div
                        className={styles.stat_dot}
                        style={{
                          backgroundColor: getColor(index),
                        }}
                      />
                      <Typography variant="caption-regular" color={carterColors['text-500']}>
                        {item?.name || ''}
                      </Typography>
                    </div>
                    <Typography variant="caption-bold" color={getColor(index)}>
                      <NumericHelper value={item?.weight} config={{ trimTo: 2 }} showTooltip mode="percentage" />
                    </Typography>
                  </div>
                  <div className={styles.progress_track}>
                    <div
                      className={styles.progress_fill}
                      style={{ width: item?.weight ? `${item.weight}%` : 0, background: getColor(index) }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.no_data}>
            <NoDataPlaceholder description="No data available to display this chart" />
          </div>
        )}
      </div>
      <div className={styles.tab_panel}>
        <div className={styles.cross_channel_header}>
          <Typography variant="body-bold" color={carterColors['text-900']}>
            Cross-channel
          </Typography>
          <div className={styles.filter_tabs}>
            <ButtonGroup
              initialActive={selectedCrossChannelFilter}
              buttons={crossChannelFilterOption}
              onClick={value => handleTabChange(value)}
            />
          </div>
        </div>
        {crossChannelData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={crossChannelData}
              layout="vertical"
              margin={{ left: 20, right: 50, top: 40, bottom: 20 }}
              barSize={25}
            >
              <XAxis type="number" domain={[0, 100]} axisLine={false} tickLine={false} unit="%" />
              <YAxis
                type="category"
                axisLine={false}
                tickLine={false}
                width={60}
                dataKey="name"
                tickFormatter={(val: string) => resolveChannelTitle(val)}
              />
              <Tooltip
                cursor={{ fill: 'transparent' }}
                labelFormatter={() => ''}
                formatter={(value: number, _name: string, props: any) => [
                  `${value}`,
                  resolveChannelTitle(props.payload.name),
                ]}
              />
              <defs>
                {crossChannelData.map((data: any, index: number) => {
                  const baseColor = getPerformanceChannelChartColor(data.name);

                  return (
                    <linearGradient
                      key={`gradient-${index}`}
                      id={`gradient-${index}`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor={baseColor} />
                      <stop offset="100%" stopColor={baseColor} stopOpacity="0.5" />
                    </linearGradient>
                  );
                })}
              </defs>
              <Bar
                dataKey="weight"
                unit="%"
                label={{
                  position: 'right',
                  formatter: (val: number) => `${val}%`,
                  fontSize: 12,
                }}
                shape={(props: any) => {
                  if (!props.value || props.value === 0) return <g />;
                  const { x, y, height, fill } = props;
                  const w = Math.max(props.width ?? 0, 4);
                  const r = Math.min(6, height / 2, w);
                  return <rect x={x} y={y} width={w} height={height} fill={fill} rx={r} ry={r} />;
                }}
              >
                {crossChannelData.map((_: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={`url(#gradient-${index})`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className={styles.no_data}>
            <NoDataPlaceholder description="No data available to display this chart" />
          </div>
        )}
      </div>
    </div>
  );
};

export default CommonTabComponent;
