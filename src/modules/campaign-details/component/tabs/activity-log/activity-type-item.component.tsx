import { useMemo } from 'react';
import { ActivityLog, ActivityType } from 'types';
import { Typography } from 'shyftlabs-dsl';
import { LabelToolTip } from '@/components/tooltip';
import { toTitleCase } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { getChangeObjectActivityWithOldValue } from '@/modules/campaign-details/helper/activity-log.helper';

interface IActivityTypeItem {
  data: ActivityLog;
}

const ActivityTypeItem: React.FC<IActivityTypeItem> = props => {
  const { data } = props;
  const { type, hyperlink, hypertext } = useMemo(() => {
    const changes = getChangeObjectActivityWithOldValue(data?.changes ?? []);
    switch (data.activityType) {
      case ActivityType.AddCampaign:
      case ActivityType.EditCampaign:
        return {
          type: 'Campaign',
          hypertext: data.campaignName,
          hyperlink: `${ROUTES.CAMPAIGN.BASE}/${data.campaignId}`,
        };
      case ActivityType.CopyCampaign:
        return {
          type: 'Campaign From',
          hypertext: `${changes.name?.oldValue}`,
          hyperlink: `${ROUTES.CAMPAIGN.BASE}/${changes.sourceCampaignId.newValue}`,
        };
      case ActivityType.AddAdItem:
      case ActivityType.EditAdItem:
        return {
          type: 'Ad Item',
          hypertext: data.adItemName,
          hyperlink: `${ROUTES.AD_ITEM.BASE}/${data.adItemId}`,
        };

      case ActivityType.EditAdItemKeywordBidMultiplier:
      case ActivityType.EditAdItemCategoryBidMultiplier:
        return {
          type: `Ad Item ${
            data.activityType === ActivityType.EditAdItemKeywordBidMultiplier ? 'Keyword' : 'Category'
          } Bid Multiplier`,
          hypertext: data.adItemName,
          hyperlink: `${ROUTES.AD_ITEM.BASE}/${data.adItemId}`,
        };

      case ActivityType.EditCreativeBidMultiplier:
        return {
          type: 'Creative Bid Multiplier',
          hypertext: data.creativeName,
          hyperlink: `${ROUTES.AD_ITEM.BASE}/${data.adItemId}?creativeId=${data.creativeId}`,
        };

      case ActivityType.AddCreative:
      case ActivityType.EditCreative:
        return {
          type: 'Creative',
          hypertext: data.creativeName,
          hyperlink: `${ROUTES.AD_ITEM.BASE}/${data.adItemId}?creativeId=${data.creativeId}`,
        };

      case ActivityType.EditCreativeKeywordBidMultiplier:
      case ActivityType.EditCreativeCategoryBidMultiplier:
        return {
          type: `Creative ${
            data.activityType === ActivityType.EditCreativeKeywordBidMultiplier ? 'Keyword' : 'Category'
          } Bid Multiplier`,
          hypertext: data.creativeName,
          hyperlink: `${ROUTES.AD_ITEM.BASE}/${data.adItemId}?creativeId=${data.creativeId}`,
        };
      default:
        return {};
    }
  }, [data]);

  const pretext =
    data.activityType === ActivityType.CopyCampaign
      ? 'Copied'
      : [ActivityType.AddCampaign, ActivityType.AddAdItem, ActivityType.AddCreative].includes(data.activityType)
      ? 'Created'
      : 'Edited';

  return (
    <Typography variant="body-semibold">
      {type ? (
        <>
          {`${pretext} ${type} `}
          <LabelToolTip trimLength={60} label={hypertext as string} url={hyperlink} />
        </>
      ) : (
        toTitleCase(data?.activityType)
      )}
    </Typography>
  );
};

export default ActivityTypeItem;
