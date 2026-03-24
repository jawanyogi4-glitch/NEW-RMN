import React, { useMemo, useState } from 'react';
import { CarterLineChart, Typography, carterColors } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { numericHelper } from '@/common/helpers';
import { DateTimeType } from '@/lib/date-time-parser';
import DateService from '@/services/date-service/date.service';
import useAccount from '@/contexts/account/account-data.hook';
import AdItemService from '@/services/ad-item/ad-item.service';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import { getSpendInsightsGraphData, spendChartLines, spendChartTitle } from '@/modules/ad-item-details/helper/ad-item-insights.helper';
import styles from './ad-item-spend.module.scss';

const AdItemSpend = () => {
  const { timeZone } = useAccount();
  const [selectedDate] = useState<{
    startDate: DateTimeType;
    endDate: DateTimeType;
  }>({
    ...new DateService().getDateRange('7_days_before_after', timeZone),
  });

  const adItemService = useMemo(() => new AdItemService(), []);
  const { adItem } = useAdItemDetailsView();
  const { data: spendData } = useSWR({ key: 'ad-item-spend-insights', id: adItem?.id }, payload =>
    payload.id ? adItemService.getAdSpendInsights({ id: Number(payload.id) }, { silent: true }) : undefined,
  );
  const performanceChart = getSpendInsightsGraphData(selectedDate, spendData?.adSpendInsights || []);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Ad Spend Forecast vs Actual Spend
        </Typography>
        <div className={styles.legend_wrapper}>
          <div className={styles.legend_text}>
            <div className={styles.legend_symbol} style={{ backgroundColor: carterColors['brand-300'] }} />
            <Typography variant="caption-regular" color={carterColors['text-900']}>
              Actual Spend
            </Typography>
          </div>
          <div className={styles.legend_text}>
            <div className={styles.legend_symbol} style={{ backgroundColor: carterColors['green-500'] }} />
            <Typography variant="caption-regular" color={carterColors['text-900']}>
              Spend Forecast
            </Typography>
          </div>
        </div>
      </div>
      <div className={styles.body_container}>
        <CarterLineChart
          data={performanceChart}
          lines={spendChartLines}
          height={273}
          tooltipFormatter={(value, _name, props) => [
            value,
            spendChartTitle[props.dataKey as keyof typeof spendChartTitle],
          ]}
          numericHelper={numericHelper}
          gridDashArray="0"
        />
      </div>
    </div>
  );
};

export default AdItemSpend;
