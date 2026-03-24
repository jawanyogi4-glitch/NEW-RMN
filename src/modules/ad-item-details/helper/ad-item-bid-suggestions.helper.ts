import { useMemo } from 'react';
import { AdItem, AdItemInsights, BidType, StatusType } from 'types';
import { numericHelper } from '@/common/helpers';
import { RecommendationKey } from './ad-item-recommendations.helper';

type TAdItemBidSuggestionsHelper = {
  adItem?: AdItem;
  insights?: AdItemInsights;
};

export const useAdItemBidSuggestionsHelper = (options: TAdItemBidSuggestionsHelper) => {
  const { adItem, insights } = options;

  const formatToCurrency = (amount = 0) =>
    numericHelper(amount, { shorten: true, append: '$', appendPosition: 'start', trimTo: 2 });

  const currentGoalTarget = formatToCurrency(adItem?.goalTarget || 0);

  const suggestedGoalTarget = formatToCurrency(insights?.suggestedBid || 0);

  const isBidSuggestionAvailable = Number(insights?.suggestedBid) > 0 && adItem?.goalTarget !== insights?.suggestedBid;

  const isSuggestedBidMoreThanMaxBid =
    adItem?.bidType === BidType.Dynamic &&
    adItem?.maxBidAmount !== null &&
    Number(adItem?.maxBidAmount) < Number(insights?.suggestedBid);

  const suggestedMaxBid = Number(insights?.suggestedBid) + 0.01;

  const potentialIncrease = useMemo(() => {
    const currentBid = adItem?.goalTarget || 0;
    const suggestedBid = insights?.suggestedBid || 0;
    if (currentBid === 0 && suggestedBid > 0) return 100;
    if (currentBid === 0) return 0;
    return Number((((suggestedBid - currentBid) / currentBid) * 100).toFixed(2));
  }, [adItem?.goalTarget, insights?.suggestedBid]);

  const noRecommendationText = useMemo(() => {
    switch (adItem?.status) {
      case StatusType.Active:
        return 'Your Ad Item is performing optimally. There are no new recommendations at the moment';
      case StatusType.Completed:
        return 'This Ad Item is complete. No further recommendations will be generated.';
      case StatusType.Denied:
        return 'This Ad Item was denied. Recommendations will be available after it is updated and resubmitted';
      case StatusType.Draft:
        return 'This Ad Item is in draft. Recommendations will be available once it’s submitted and live';
      case StatusType.Inactive:
        return 'This Ad Item is inactive. No new recommendations are available while it remains in this state.';
      case StatusType.Paused:
        return 'This Ad Item is paused. Resume it to receive new performance recommendations.';
      case StatusType.Pending:
        return 'This Ad Item is awaiting approval. Recommendations will appear once it’s approved and active';
      default:
        return '';
    }
  }, [adItem?.status]);

  const recommendationsArr = useMemo(() => {
    const baseArr: Array<{
      title: string;
      key: RecommendationKey;
      current?: string;
      recommended: string;
      disabled?: boolean;
    }> = [
      {
        title: 'Update Bid',
        key: RecommendationKey.GoalTarget,
        current: `Current Bid: ${currentGoalTarget}`,
        recommended: `Recommended Bid: ${suggestedGoalTarget}`,
      },
    ];

    if (isSuggestedBidMoreThanMaxBid) {
      baseArr.push({
        title: 'Update Max Bid',
        key: RecommendationKey.GoalTarget,
        disabled: true,
        ...(adItem?.maxBidAmount !== null && { current: `Current Max Bid: ${formatToCurrency(adItem?.maxBidAmount)}` }),
        recommended: `Recommended Max Bid: ${formatToCurrency(suggestedMaxBid)}`,
      });
    }

    return baseArr;
  }, [currentGoalTarget, suggestedGoalTarget, isSuggestedBidMoreThanMaxBid, adItem?.maxBidAmount, suggestedMaxBid]);

  return {
    potentialIncrease,
    noRecommendationText,
    currentGoalTarget,
    suggestedGoalTarget,
    suggestedMaxBid,
    isSuggestedBidMoreThanMaxBid,
    isBidSuggestionAvailable,
    recommendationsArr,
  };
};
