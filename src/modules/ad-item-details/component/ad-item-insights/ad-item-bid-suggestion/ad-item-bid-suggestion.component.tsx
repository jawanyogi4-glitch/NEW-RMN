import { MoveUpIcon } from 'lucide-react';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { useState } from 'react';
import { AdItemInsights, AdItemInsightsInput, StatusType } from 'types';
import { Dialog, Skeleton } from '@/lib/material-ui';
import FieldItem from '@/components/field-item/field-item.component';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import { toTitleCase } from '@/common/helpers';
import { RecommendationKey } from '@/modules/ad-item-details/helper/ad-item-recommendations.helper';
import { useAdItemBidSuggestionsHelper } from '@/modules/ad-item-details/helper/ad-item-bid-suggestions.helper';
import { AdItemRecommendationsApprovalDialog } from '../ad-item-recommendations-approval-dialog/ad-item-recommendations-approval-dialog.component';
import styles from './ad-item-bid-suggestion.module.scss';

type TAdItemBidSuggestion = {
  isLoading: boolean;
  insights?: AdItemInsights;
  handleBidApply: (input: AdItemInsightsInput, successText?: string) => void;
};

const AdItemBidSuggestion: React.FC<TAdItemBidSuggestion> = props => {
  const { isLoading, insights, handleBidApply } = props;
  const { adItem, canEditAdItem } = useAdItemDetailsView();
  const [isApplyDialogVisible, setIsApplyDialogVisible] = useState<boolean>(false);

  const {
    potentialIncrease,
    currentGoalTarget,
    suggestedGoalTarget,
    suggestedMaxBid,
    isBidSuggestionAvailable,
    isSuggestedBidMoreThanMaxBid,
    recommendationsArr,
    noRecommendationText,
  } = useAdItemBidSuggestionsHelper({ adItem, insights });

  const handleDialogClose = () => {
    setIsApplyDialogVisible(false);
  };

  const handleDialogApply = async (options: { type: string }) => {
    handleDialogClose();
    const adItemInsightsInput: AdItemInsightsInput = {
      adItemId: adItem?.id,
      underReview: options.type === 'approve',
      recommendation: {
        goalTarget: insights?.suggestedBid,
        ...(isSuggestedBidMoreThanMaxBid && {
          maxBidAmount: suggestedMaxBid,
        }),
      },
    };
    const successText =
      options.type === 'approve'
        ? 'Your Bid Suggestion has been sent for approval!'
        : 'Your Bid Suggestion has been saved as Draft!';

    handleBidApply(adItemInsightsInput, successText);
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Bid Optimization
        </Typography>
        <Skeleton variant="rectangular" className={styles.no_bid_suggestions} />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Bid Optimization
      </Typography>
      {isBidSuggestionAvailable ? (
        <div className={styles.bid_suggestions}>
          <div className={styles.bid_row}>
            <FieldItem label="Current Goal Bid" value={currentGoalTarget} className={styles.field_item} />
            <FieldItem label="Bid Type" value={toTitleCase(adItem?.bidType as string)} className={styles.field_item} />
          </div>
          <div className={styles.suggestion_row}>
            <div className={styles.suggestion_item}>
              <Typography variant="caption-medium" color={carterColors['green-700']}>
                Suggested Bid
              </Typography>
              <Typography variant="subtitle-semibold" color={carterColors['green-700']}>
                {suggestedGoalTarget}
              </Typography>
            </div>
            <div className={styles.suggestion_item}>
              <Typography variant="caption-medium" color={carterColors['green-700']}>
                Potential Increase
              </Typography>
              <div className={styles.increase_wrapper}>
                <MoveUpIcon size={20} color={carterColors['green-700']} />
                <Typography variant="subtitle-semibold" color={carterColors['green-700']}>
                  {potentialIncrease.toLocaleString()}%
                </Typography>
              </div>
            </div>
          </div>
          <Button
            label="Apply Changes"
            size="small"
            className={styles.apply_button}
            onClick={() => setIsApplyDialogVisible(true)}
          />
        </div>
      ) : (
        <div className={styles.no_bid_suggestions}>
          <Typography variant="body-medium" color={carterColors['text-500']}>
            {noRecommendationText}
          </Typography>
        </div>
      )}
      <Dialog open={isApplyDialogVisible} maxWidth="md" onClose={handleDialogClose}>
        <AdItemRecommendationsApprovalDialog
          isBidType
          recommendations={recommendationsArr}
          showMaxBidWarning={isSuggestedBidMoreThanMaxBid}
          initialSelection={RecommendationKey.GoalTarget}
          handleClose={handleDialogClose}
          handleApply={handleDialogApply}
          isActionable={{
            saveAsDraft: canEditAdItem,
            saveAndSubmit: canEditAdItem && adItem?.status === StatusType.Active,
          }}
        />
      </Dialog>
    </div>
  );
};

export default AdItemBidSuggestion;
