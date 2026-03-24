import React, { useMemo, useState } from 'react';
import { ButtonGroup, Tooltip, Typography, carterColors } from 'shyftlabs-dsl';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { InfoIcon } from 'lucide-react';
import useSWR from 'swr';
import AdItemService from '@/services/ad-item/ad-item.service';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import {
  deviceDistributionEnum,
  renderActiveShape,
  renderCustomizedLabel,
} from '@/modules/ad-item-details/helper/ad-item-insights.helper';
import { CommonPieNoData } from '@/common/chart.helper';
import styles from './ad-item-device-distribution.module.scss';

const AdItemDeviceDistribution = () => {
  const [activeIndex, setActiveIndex] = useState(-1);
  const colors = [carterColors['pink'], carterColors['brand-300'], carterColors['orange-500']];

  const adItemService = useMemo(() => new AdItemService(), []);
  const { adItem } = useAdItemDetailsView();
  const { data: distributionData } = useSWR({ key: 'ad-item-device-distribution-insights', id: adItem?.id }, payload =>
    payload.id
      ? adItemService.getDeviceAndOsDistributionInsights({ id: Number(payload.id) }, { silent: true })
      : undefined,
  );

  const distributionInsights = distributionData?.adItemDeviceAndOsInsights;
  const [toggleButton, setToggleButton] = useState<'devices' | 'operatingSystems'>('devices');
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.title_wrapper}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Device Distribution
          </Typography>
          <Tooltip title="Device distribution is based on the Impressions for your Ad.">
            <InfoIcon size={16} />
          </Tooltip>
        </div>
        <ButtonGroup
          buttons={deviceDistributionEnum}
          onClick={(label: string) => {
            setToggleButton(label === 'Devices' ? 'devices' : 'operatingSystems');
          }}
        />
      </div>
      <div className={styles.body_container}>
        <ResponsiveContainer width="100%" height={400}>
          <PieChart>
            {!distributionInsights || distributionInsights?.[toggleButton].length === 0 ? (
              CommonPieNoData({ styleClass: styles.text_wrap })
            ) : (
              <Pie
                cx="50%"
                cy="50%"
                data={distributionInsights?.[toggleButton]}
                innerRadius={65}
                outerRadius={120}
                fill={carterColors['brand-300']}
                dataKey="share"
                label={props => renderCustomizedLabel(props)}
                labelLine={false}
                activeIndex={activeIndex}
                activeShape={renderActiveShape}
                onMouseEnter={(_, index) => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(-1)}
              >
                {distributionInsights?.[toggleButton].map((_, index) => (
                  <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                ))}
              </Pie>
            )}
          </PieChart>
        </ResponsiveContainer>
        {distributionInsights?.[toggleButton].map((data, index) => (
          <div className={styles.option_wrapper}>
            <div className={styles.option_info}>
              <div className={styles.option_title}>
                <div className={styles.dot} style={{ backgroundColor: colors[index] }} />
                <Typography variant="body-bold">{data.name}</Typography>
              </div>
              <Typography variant="caption-bold">{data.totalImpressions}</Typography>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdItemDeviceDistribution;
