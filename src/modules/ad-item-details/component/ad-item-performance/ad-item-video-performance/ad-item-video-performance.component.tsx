import { ButtonGroup, carterColors, Typography } from 'shyftlabs-dsl';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Skeleton } from '@/lib/material-ui';
import { getVideoAdPerformanceData } from '@/modules/ad-item-details/helper/ad-item-performance.helper';
import VideoPerformanceService from '@/services/video-performance/videoPerformance.service';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import { numericHelper } from '@/common/helpers';
import PerformanceCard from '../performance-card/performance-card.component';
import styles from './ad-item-video-performance.module.scss';

const AdItemVideoPerformance = () => {
  const { adItem } = useAdItemDetailsView();

  const [activeView, setActiveView] = useState<'all' | 'unique'>('unique');
  const videoPerformanceService = useMemo(() => new VideoPerformanceService(), []);

  const { data, isLoading } = useSWR({ key: 'videoPerformanceById', id: adItem?.id }, payload =>
    payload.id ? videoPerformanceService.getPerformanceByAdItemId({ id: payload.id }, { silent: true }) : undefined,
  );

  const { videoMetrics, videoChartData, hasGraphData } = getVideoAdPerformanceData({
    data: data?.data?.videoPerformanceByAdItemId,
    isTotal: activeView === 'all',
  });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="h3-semibold" color={carterColors['text-900']}>
          Video Performance
        </Typography>
        <ButtonGroup
          buttons={[
            {
              label: 'Unique Views',
            },
            {
              label: 'Total Views',
            },
          ]}
          onClick={(label: string) => {
            setActiveView(label === 'Unique Views' ? 'unique' : 'all');
          }}
        />
      </div>
      {isLoading ? (
        <>
          <div className={styles.cards_wrapper}>
            {videoMetrics.map(item => (
              <Skeleton
                key={item.title}
                variant="rectangular"
                height={80}
                width={`${100 / videoMetrics.length - 1}%`}
              />
            ))}
          </div>
          <Skeleton width="100%" height={270} variant="rectangular" />
        </>
      ) : (
        <>
          <div className={styles.cards_wrapper}>
            {videoMetrics.map(item => (
              <PerformanceCard key={item.title} title={item.title} value={numericHelper(item.value)} />
            ))}
          </div>
          {hasGraphData ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={videoChartData} barCategoryGap={0} margin={{ top: 24 }}>
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" label={<CustomTopLabel data={videoChartData} />}>
                  {videoChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className={styles.video_ad_chart}>
              <Typography>No Records Found</Typography>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const CustomTopLabel = ({ x, y, width, data, index }: any) => {
  const difference = data[index]?.difference;
  if (index === 0 || !difference) {
    return null;
  }
  return (
    <text
      x={x + width / 2}
      y={y - 6}
      fill={difference > 0 ? carterColors['green-500'] : carterColors['red-500']}
      textAnchor="middle"
    >
      {difference}%
    </text>
  );
};

export default AdItemVideoPerformance;
