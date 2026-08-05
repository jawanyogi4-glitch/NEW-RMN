import useSWR from 'swr';
import { useMemo } from 'react';
import { AdItemInsightsInput } from 'types';
import AdItemService from '@/services/ad-item/ad-item.service';
import { showAlert } from '@/redux/actions';
import { useAdItemDetailsView } from '../../context/ad-item-details-view.context';
import AdItemForecast from './ad-item-forecast/ad-item-forecast.component';
import styles from './ad-item-insights.module.scss';
import AdItemBidSuggestion from './ad-item-bid-suggestion/ad-item-bid-suggestion.component';
import AdItemRecommendations from './ad-item-recommendations/ad-item-recommendations.component';
import AdItemSpend from './ad-item-spend/ad-item-spend.component';
import AdItemEngagement from './ad-item-engagement/ad-item-engagement.component';
import AdItemDeviceDistribution from './ad-item-device-distribution/ad-item-device-distribution.component';
import AdItemAttributionFunnel from './ad-item-attribution-funnel/ad-item-attribution-funnel.component';
import AdItemGeolocation from './ad-item-geolocation/ad-item-geolocation.component';

interface IAdItemInsightsProps {
  refetchAdItemDetailsWithScenarios: () => void;
}

const AdItemInsights: React.FC<IAdItemInsightsProps> = ({ refetchAdItemDetailsWithScenarios }) => {
  const { adItem } = useAdItemDetailsView();
  const adItemService = useMemo(() => new AdItemService(), []);

  const {
    data: insightsData,
    isLoading: isLoadingInsights,
    mutate: getInsightsData,
  } = useSWR({ key: 'ad-item-insights', id: adItem?.id }, payload =>
    payload.id ? adItemService.getAdItemsInsightsByIds({ id: Number(payload.id) }, { silent: true }) : undefined,
  );

  const insights = insightsData?.getAdItemInsightById;
  const handleBidApply = async (adItemInsightsInput: AdItemInsightsInput, successText = '') => {
    const response = await adItemService.applyAdItemSuggestions({ adItemInsightsInput });
    if (response?.applyAdItemSuggestion?.id) {
      showAlert({
        title: successText,
        variant: 'success',
      });
      getInsightsData();
      refetchAdItemDetailsWithScenarios();
    }
  };

  return (
    <div className={styles.container}>
      <AdItemRecommendations />
      <div className={styles.recommendation_container}>
        <AdItemForecast insights={insights} isLoading={isLoadingInsights} />
        <AdItemBidSuggestion isLoading={isLoadingInsights} insights={insights} handleBidApply={handleBidApply} />
      </div>
      <AdItemSpend />
      <div className={styles.grid_wrapper}>
        <AdItemEngagement />
        <AdItemDeviceDistribution />
        <AdItemAttributionFunnel />
      </div>
      <AdItemGeolocation />
    </div>
  );
};

export default AdItemInsights;
