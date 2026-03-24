import { carterColors, Typography } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import { AdItemInsights } from 'types';
import { numericHelper } from '@/common/helpers';
import { Skeleton } from '@/lib/material-ui';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import styles from './ad-item-forecast.module.scss';

const ForecastBar: React.FC<{
  current: number;
  total: number;
  title: React.ReactNode;
  textColor?: string;
  backgroundColor?: string;
  underspend?: boolean;
}> = ({ current, title, total, textColor = carterColors.white, backgroundColor, underspend }) => {
  const width = (current / total) * 100;
  return (
    <div
      className={styles.forecast_bar}
      style={{
        width: `${width}%`,
      }}
    >
      {title}
      <div className={styles.bar_item} data-underspend={underspend} style={{ backgroundColor }}>
        <Typography color={textColor} variant="body-medium">
          {numericHelper(current, { shorten: true, trimTo: 2, append: '$', appendPosition: 'start' })}
        </Typography>
      </div>
    </div>
  );
};

type TAdItemForecast = {
  insights?: AdItemInsights;
  isLoading?: boolean;
};

const AdItemForecast: React.FC<TAdItemForecast> = props => {
  const { insights, isLoading = true } = props;
  const { adItem } = useAdItemDetailsView();

  const forecastGraph = useMemo(() => {
    const totalBudget = adItem?.totalBudget || 0;
    const currentSpent = adItem?.adSpent || 0;
    const forecastedAdditional = (insights?.adSpendForecast || 0) - currentSpent;
    const remaining = totalBudget - (insights?.adSpendForecast || 0);
    const totalAmount = totalBudget > 0 ? totalBudget : currentSpent + forecastedAdditional;
    const baseArr: Array<{
      current: number;
      total: number;
      textColor?: string;
      backgroundColor: string;
      title: React.ReactNode;
      underspend?: boolean;
    }> = [];
    if (currentSpent > 0) {
      baseArr.push({
        current: currentSpent,
        total: totalAmount,
        backgroundColor: carterColors['light-blue'],
        title: (
          <div className={styles.bar_title}>
            <Typography variant="body-medium">Delivered:</Typography>
            <Typography variant="body-medium" color={carterColors['light-blue']}>
              {numericHelper(currentSpent, { trimTo: 5, append: '$', appendPosition: 'start' })}
            </Typography>
          </div>
        ),
      });
    }
    if (forecastedAdditional > 0) {
      baseArr.push({
        current: forecastedAdditional,
        total: totalAmount,
        backgroundColor: carterColors.green,
        title: (
          <div className={styles.bar_title}>
            <Typography variant="body-medium">Likely to Deliver:</Typography>
            <Typography variant="body-medium" color={carterColors.green}>
              {numericHelper(forecastedAdditional, { trimTo: 5, append: '$', appendPosition: 'start' })}
            </Typography>
          </div>
        ),
      });
    }
    if (remaining > 0) {
      baseArr.push({
        current: remaining,
        total: totalAmount,
        backgroundColor: 'transparent',
        textColor: carterColors['text-800'],
        underspend: true,
        title: (
          <div className={styles.bar_title}>
            <Typography variant="body-semibold">Missed Opportunity:</Typography>
            <Typography variant="body-semibold" color={carterColors['text-800']}>
              {numericHelper(remaining, { trimTo: 5, append: '$', appendPosition: 'start' })}
            </Typography>
          </div>
        ),
      });
    }
    return baseArr;
  }, [adItem, insights]);

  const hasForecastOrSpendData =
    Number(adItem?.adSpent) > 0 || Number(insights?.adSpendForecast || 0) - Number(adItem?.adSpent) > 0;

  return (
    <div className={styles.container}>
      <div className={styles.title_wrapper}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Ad Spend Forecast
        </Typography>
      </div>
      {isLoading ? (
        <Skeleton variant="text" height="100%" />
      ) : hasForecastOrSpendData ? (
        <div className={styles.content_wrapper}>
          <div className={styles.bar_container}>
            {forecastGraph.map(item => (
              <ForecastBar key={item.backgroundColor} {...item} />
            ))}
          </div>
          <div className={styles.total_budget}>
            <Typography variant="body-large-semibold" color={carterColors['brand-700']}>
              Total Budget:{' '}
              {numericHelper(adItem?.totalBudget || 0, {
                append: '$',
                appendPosition: 'start',
                shorten: true,
                trimTo: 2,
              })}
            </Typography>
          </div>
        </div>
      ) : (
        <div className={styles.center_text}>
          <Typography>No forecast or ad spend data is available at the moment.</Typography>
        </div>
      )}
    </div>
  );
};

export default AdItemForecast;
