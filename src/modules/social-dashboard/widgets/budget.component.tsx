import React from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Box } from '@mui/system';
import { LinearProgress } from '@mui/material';
import { AdTypePerformance, CrossPlatformAdTypeResponse } from 'types';
import { chartPlotter } from '@/layouts/details-page-layout/helper/chart-plotter.helper';
import { CommonPieNoData } from '@/common/chart.helper';
import styles from '../styles/social-dashboard.module.scss';

type CrossPlatformAdTypeProps = {
  props: (Omit<CrossPlatformAdTypeResponse, '__typename'> | null | undefined) | null | undefined;
};

const BudgetComponent = ({ props }: CrossPlatformAdTypeProps) => {
  const budgetData = props?.adTypes ?? [];
  const { data: budgetPieData, total: budgetPieTotal } = chartPlotter(budgetData, 'spendPerc', 'adType');
  const colors = [
    '#1877F2', // blue
    '#4CAF50', // green
    '#6001D2', // purple
    '#F59F0B', // orange
  ];
  return (
    <div className={styles.section_wrap}>
      <div className={styles.header_container}>
        <Typography variant="h3-semibold" color={carterColors['text-900']}>
          Creative Type Performance
        </Typography>
      </div>
      <div className={styles.chart_container}>
        <div className={styles.left_section}>
          <Typography textAlign="center" variant="h2-bold" color={carterColors['text-700']}>
            {props?.budgetUtilized ?? 0}%
          </Typography>
          <Typography textAlign="center" variant="body-large-medium" color={carterColors['text-700']}>
            Overall Budget Utilization
          </Typography>
          <ResponsiveContainer width="100%" height={273}>
            <PieChart>
              {budgetPieTotal === 0 ? (
                CommonPieNoData({ styleClass: styles.text_wrap })
              ) : (
                <Pie
                  cx="50%"
                  cy="50%"
                  data={budgetPieData}
                  innerRadius={40}
                  outerRadius={80}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                >
                  {budgetPieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
              )}
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className={styles.right_section}>
          <Typography variant="body-large-medium" color={carterColors['text-700']}>
            Channel Budget Details
          </Typography>
          <div className={styles.channel_budget_wrap}>
            {budgetData.length === 0 ? (
              <div className={styles.no_data}>
                <Typography>No Data Found</Typography>
              </div>
            ) : (
              budgetData.map((data: AdTypePerformance, index: number) => (
                <div key={index} className={styles.budget_items}>
                  <div className={styles.heading}>
                    <div className={styles.title}>
                      <div className={styles.dot} style={{ backgroundColor: colors[index % colors.length] }} />
                      <Typography variant="body-semibold" color={carterColors['text-900']}>
                        {data?.adType}
                      </Typography>
                    </div>
                    <Typography variant="body-medium" color={carterColors['text-700']}>
                      {data?.spendPerc}%
                    </Typography>
                  </div>
                  <div className={styles.sub_heading}>
                    <Typography variant="body-medium" color={carterColors['text-700']}>
                      Budget: {data?.budgetSpend}
                    </Typography>
                    <Typography variant="body-medium" color={carterColors['text-700']}>
                      Actual: {data?.totalBudget}
                    </Typography>
                  </div>
                  <Box sx={{ width: '100%' }}>
                    <LinearProgress
                      variant="determinate"
                      value={data?.spendPerc ?? 0}
                      sx={{
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: colors[index % colors.length],
                        },
                        bgcolor: '#eeeeee',
                        height: '12px',
                        borderRadius: '9999px',
                      }}
                    />
                  </Box>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BudgetComponent;
