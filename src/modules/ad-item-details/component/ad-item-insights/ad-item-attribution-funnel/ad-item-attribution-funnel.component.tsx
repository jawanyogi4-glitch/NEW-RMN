import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CarterFunnelChart, Tooltip, Typography, carterColors } from 'shyftlabs-dsl';
import useSWR from 'swr';
import AdItemService from '@/services/ad-item/ad-item.service';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import { InfoIcon } from '@/lib/icons';
import {
  linkColors,
  nodeColors,
  useAdItemAttributionFunnelHelper,
} from '@/modules/ad-item-details/helper/ad-item-attribution-funnel.helper';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import styles from './ad-item-attribution-funnel.module.scss';

const AdItemAttributionFunnel = () => {
  const adItemService = useMemo(() => new AdItemService(), []);
  const { adItem } = useAdItemDetailsView();
  const { data: attributionData } = useSWR({ key: 'ad-item-attribution-insights', id: adItem?.id }, payload =>
    payload.id ? adItemService.getAttributeFunnelInsight({ id: Number(payload.id) }, { silent: true }) : undefined,
  );

  const bodyContainerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 400, height: 400 });

  useEffect(() => {
    const updateDimensions = () => {
      if (bodyContainerRef.current) {
        const { width, height } = bodyContainerRef.current.getBoundingClientRect();
        setDimensions({
          width: Math.max(width, 300),
          height: Math.max(height, 300),
        });
      }
    };

    // Initial measurement
    updateDimensions();

    // Add resize listener
    window.addEventListener('resize', updateDimensions);

    // Cleanup
    return () => {
      window.removeEventListener('resize', updateDimensions);
    };
  }, []);

  const insights = attributionData?.adItemAttributionInsights ?? {};

  const { chartData, getNodeTooltip, getLinkTooltip, getNodeText } = useAdItemAttributionFunnelHelper({ insights });
  const isAllZero = Object.entries(insights)
    .filter(([key]) => key !== '__typename') // ignore meta keys
    .every(([, value]) => value === 0);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.title_wrapper}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            User Attribution Funnel
          </Typography>
          <Tooltip title="This funnel shows how users move from seeing your ad (Impressions) → clicking it (Clicks) → and finally converting (Conversions).">
            <InfoIcon size={16} />
          </Tooltip>
        </div>
      </div>
      <div className={styles.body_container}>
        {attributionData && !isAllZero ? (
          <CarterFunnelChart
            chartData={chartData}
            width={dimensions.height - 60}
            height={dimensions.width}
            nodeColors={nodeColors}
            linkColors={linkColors}
            nodeTooltip={getNodeTooltip}
            linkTooltip={getLinkTooltip}
            nodeText={getNodeText}
          />
        ) : (
          <NoDataPlaceholder className={styles.no_data} title="No Data Found" description="" />
        )}
      </div>
    </div>
  );
};

export default AdItemAttributionFunnel;
