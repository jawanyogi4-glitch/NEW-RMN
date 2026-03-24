import React from 'react';
import { Tooltip as CarterTooltip, Typography, carterColors } from 'shyftlabs-dsl';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Box } from '@mui/system';
import { LinearProgress } from '@mui/material';
import { OffsiteTargetingPerformance } from 'types';
import { CommonPieNoData } from '@/common/chart.helper';
import { chartPlotter } from './helper/chart-plotter.helper';
import styles from './styles/targeting-performance-tab-common.module.scss';

interface ITargetingDataConfiguration {
  name: string;
  value: number;
}

/*@TODO: Type fix RENUKA  */
// interface CustomLabelProps extends any{
//   x: number;
//   y: number;
//   value: string;
// }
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
      <CarterTooltip title={value}>
        <text x={x} y={y - 5} fill="#333333" textAnchor="start" fontSize="12px" style={{ fontWeight: 400 }}>
          {trimText(value)}
        </text>
      </CarterTooltip>
    </g>
  );
};

const TargetingPerformanceTabCommonComponent = ({
  targetingPerformance,
  enableHeading,
}: {
  targetingPerformance: OffsiteTargetingPerformance;
  enableHeading?: boolean;
}) => {
  // TODO: Remove the widgets
  const keywords: Array<any> = [];
  const languages: Array<any> = [];
  const operatingSystems: Array<any> = [];
  const geoLocations = targetingPerformance?.geoLocations ? targetingPerformance?.geoLocations?.slice(0, 5) : [];
  const devices = targetingPerformance?.devices ? targetingPerformance?.devices : [];
  const genders = targetingPerformance?.genders ? targetingPerformance?.genders : [];
  const barSize = 32;
  const colors = [
    '#1877F2', // blue
    '#4CAF50', // green
    '#6001D2', // purple
    '#F59F0B', // orange
  ];

  const getColor = (index: number): string => {
    return colors[index % colors.length];
  };

  // const geoLocationsData = geoLocations
  //   ?.sort((a, b) => (Number(a?.weight) > Number(b?.weight) ? -1 : 1))
  //   ?.map(item => ({
  //     value: Number(item?.weight ?? 0),
  //     name: `${item?.geography?.city}, ${item?.geography?.state}, ${item?.geography?.country}`,
  //   }));
  // const geoLocationsTotal = geoLocations.reduce((acc, item) => {
  //   const sum = acc + Number(item?.weight ?? 0);
  //   return sum;
  // }, 0);

  const geoLocationsProcessed = geoLocations?.map(item => ({
    ...item,
    name: [item?.geography?.city, item?.geography?.state, item?.geography?.country].filter(Boolean).join(', ') || '',
  }));
  const { data: geoLocationsData, total: geoLocationsTotal } = chartPlotter(geoLocationsProcessed || [], 'weight');

  const { data: keywordsData, total: keywordsTotal } = chartPlotter(keywords, 'weight');
  const { data: languagesData } = chartPlotter(languages, 'weight');
  const { data: gendersData, total: gendersTotal } = chartPlotter(genders, 'weight');
  const { data: devicesData, total: devicesTotal } = chartPlotter(devices, 'weight');
  const { data: operatingSystemsData } = chartPlotter(operatingSystems, 'weight');

  return (
    <div className={styles.targeting_container}>
      {enableHeading && (
        <div className={styles.heading_section}>
          <Typography variant="h3-semibold" color={carterColors['text-900']}>
            Targeting Performance
          </Typography>
        </div>
      )}
      <div className={styles.section} style={{ paddingTop: !enableHeading ? '32px' : '0px' }}>
        <div className={styles.sub_section}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Keywords
          </Typography>
          <div className={styles.subheading}>
            <Typography variant="body-semibold" color={carterColors['text-800']}>
              Top 5 Keywords
            </Typography>
            <Typography variant="body-semibold" color={carterColors['text-800']}>
              Share of impressions
            </Typography>
          </div>
          {keywordsTotal === 0 ? (
            <div className={styles.no_data}>
              <Typography>No Data Found</Typography>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                width: '100%',
                marginTop: '-30px',
                height: keywordsData.length * (barSize + 40) + 40,
              }}
            >
              <div style={{ flex: 1 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={keywordsData}
                    layout="vertical"
                    margin={{ left: 20, right: 20, top: 40, bottom: 20 }}
                    barSize={32}
                    barGap={24}
                  >
                    <CartesianGrid horizontal={false} stroke="#E5E5E5" strokeDasharray="3 3" />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={false} domain={[0, 100]} />
                    <YAxis hide type="category" dataKey="name" />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {keywordsData.map((entry: ITargetingDataConfiguration, index) => (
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
                  gridTemplateRows: `repeat(${keywordsData.length}, ${barSize}px)`,
                  gap: '35px',
                  alignContent: 'start',
                }}
              >
                {keywordsData.map(item => (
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
                    {`${item.value}%`}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className={styles.sub_section}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Geo Locations
          </Typography>
          <div className={styles.subheading}>
            <Typography variant="body-semibold" color={carterColors['text-800']}>
              Top 5 Geo Location
            </Typography>
            <Typography variant="body-semibold" color={carterColors['text-800']}>
              Share of impressions
            </Typography>
          </div>
          {geoLocationsTotal === 0 ? (
            <div className={styles.no_data}>
              <Typography>No Data Found</Typography>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                width: '100%',
                height: geoLocationsData.length * (barSize + 40) + 40,
              }}
            >
              <div style={{ flex: 1 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={geoLocationsData}
                    layout="vertical"
                    margin={{ left: 20, right: 20, top: 40, bottom: 20 }}
                    barSize={32}
                    barGap={24}
                  >
                    <CartesianGrid horizontal={false} stroke="#E5E5E5" strokeDasharray="3 3" />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={false} domain={[0, 100]} />
                    <YAxis hide type="category" dataKey="name" />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {geoLocationsData.map((entry: ITargetingDataConfiguration, index: number) => (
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
                  gridTemplateRows: `repeat(${geoLocationsData.length}, ${barSize}px)`,
                  gap: '35px',
                  alignContent: 'start',
                }}
              >
                {geoLocationsData.map((item: ITargetingDataConfiguration) => (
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
                    {`${item.value}%`}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className={styles.section}>
        <div className={styles.sub_section}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Language
          </Typography>
          {languagesData.length === 0 ? (
            <div className={styles.no_data}>
              <Typography>No Data Found</Typography>
            </div>
          ) : (
            <div className={styles.language_wrap}>
              {languagesData.map((data: ITargetingDataConfiguration, index: number) => (
                <div key={data.name} className={styles.language_items}>
                  <Typography variant="caption-semibold" color={carterColors['text-900']}>
                    {data.name}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', width: '50%' }}>
                    <Box sx={{ minWidth: 35 }}>
                      <Typography>{`${Math.round(data.value)}%`}</Typography>
                    </Box>
                    <Box sx={{ width: '100%', ml: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={data.value}
                        sx={{
                          '& .MuiLinearProgress-bar': {
                            backgroundColor: colors[index % colors.length],
                          },
                          bgcolor: '#fff',
                          height: '12px',
                          borderRadius: '9999px',
                        }}
                      />
                    </Box>
                  </Box>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className={styles.sub_section}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Platforms
          </Typography>
          {operatingSystemsData.length === 0 ? (
            <div className={styles.no_data}>
              <Typography>No Data Found</Typography>
            </div>
          ) : (
            <div className={styles.language_wrap}>
              {operatingSystemsData.map((data: ITargetingDataConfiguration, index: number) => (
                <div key={data.name} className={styles.language_items}>
                  <Typography variant="caption-semibold" color={carterColors['text-900']}>
                    {data.name}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', width: '50%' }}>
                    <Box sx={{ minWidth: 35 }}>
                      <Typography>{`${Math.round(data.value)}%`}</Typography>
                    </Box>
                    <Box sx={{ width: '100%', ml: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={data.value}
                        sx={{
                          '& .MuiLinearProgress-bar': {
                            backgroundColor: colors[index % colors.length],
                          },
                          bgcolor: '#fff',
                          height: '12px',
                          borderRadius: '9999px',
                        }}
                      />
                    </Box>
                  </Box>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className={styles.section}>
        <div className={styles.sub_section}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Gender
          </Typography>
          <ResponsiveContainer width="100%" height={273}>
            <PieChart>
              {gendersTotal === 0 ? (
                CommonPieNoData({ styleClass: styles.text_wrap })
              ) : (
                <Pie
                  cx="50%"
                  cy="50%"
                  data={gendersData}
                  innerRadius={30}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {gendersData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
              )}
              <Tooltip formatter={(value: number) => `${value}%`} />
            </PieChart>
          </ResponsiveContainer>
          {gendersData.map((data, index) => (
            <div className={styles.pieValueWrap}>
              <div className={styles.headings}>
                <div className={styles.dot} style={{ backgroundColor: colors[index % colors.length] }} />
                <Typography variant="caption-semibold" color={carterColors['text-900']}>
                  {data.name}
                </Typography>
              </div>
              <Typography variant="caption-semibold" color={carterColors['text-900']}>
                {data.value}%
              </Typography>
            </div>
          ))}
        </div>
        <div className={styles.sub_section}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Device Distribution
          </Typography>
          <ResponsiveContainer width="100%" height={273}>
            <PieChart>
              {devicesTotal === 0 ? (
                CommonPieNoData({ styleClass: styles.text_wrap })
              ) : (
                <Pie
                  cx="50%"
                  cy="50%"
                  data={devicesData}
                  innerRadius={30}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {devicesData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
              )}
              <Tooltip formatter={(value: number) => `${value}%`} />
            </PieChart>
          </ResponsiveContainer>
          {devicesData.map((data, index) => (
            <div key={data.name} className={styles.pieValueWrap}>
              <div className={styles.headings}>
                <div className={styles.dot} style={{ backgroundColor: colors[index % colors.length] }} />
                <Typography variant="caption-semibold" color={carterColors['text-900']}>
                  {data.name}
                </Typography>
              </div>
              <Typography variant="caption-semibold" color={carterColors['text-900']}>
                {data.value}%
              </Typography>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TargetingPerformanceTabCommonComponent;
