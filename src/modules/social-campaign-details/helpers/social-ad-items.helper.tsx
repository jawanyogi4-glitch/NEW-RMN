import { useRouter } from 'next/router';
import { useMemo } from 'react';
import { UnifiedAdItem, StatusType } from 'types';
import { Typography } from 'shyftlabs-dsl';
import ROUTES from '@/common/routes';
import { showDialog } from '@/redux/actions';
import logger from '@/common/logger';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';

export const useAdItemHelper = () => {
  const router = useRouter();
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  // const { showConfirmationDialog } = useCampaignWarning();

  const handleAdItemEdit = (adItem: UnifiedAdItem, _config = { validate: true }) => {
    // if (adItem?.status === StatusType.Pending && config.validate) {
    //   showConfirmationDialog({
    //     description: CAMPAIGN_WARNING_TITLES.EDIT_AD_ITEM,
    //     confirmHandler: () => {
    //       router.push({
    //         pathname: ROUTES.AD_ITEM.EDIT,
    //         query: {
    //           campaignId: adItem.campaignId,
    //           adItemId: adItem.id,
    //         },
    //       });
    //     },
    //   });
    //   return;
    // }
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_EDIT,
      query: {
        campaignId: adItem?.campaignId,
        adItemId: adItem?.id,
      },
    });
  };

  const onStatusClick = (adItem: UnifiedAdItem, handleConfirmSuccess?: () => void) => {
    const isActive = adItem.status === StatusType.Active;
    showDialog({
      title: isActive ? 'Pause Ad Item ?' : 'Resume Ad Item ?',
      variant: isActive ? 'warning' : 'info',
      description: (
        <Typography>
          This action will {isActive ? 'pause' : 'resume'} <strong>{adItem.name}</strong> Ad Item.`
        </Typography>
      ),
      confirmButtonProps: {
        label: `Yes, ${isActive ? 'Pause' : 'Resume'}`,
        onClick: () => {
          adItemService
            .updateAdItemStatus({
              id: adItem.id as string,
              status: isActive ? StatusType.Paused : StatusType.Active,
            })
            .then(() => {
              handleConfirmSuccess?.();
            })
            .catch(err => {
              logger.error(err);
            });
        },
      },
      rejectButtonProps: {
        label: 'Cancel',
        color: 'inherit',
      },
    });
  };

  const onSuspendClick = (adItem: UnifiedAdItem, handleConfirmSuccess?: () => void) => {
    showDialog({
      title: 'Disable Ad Item ?',
      variant: 'danger',
      description: (
        <Typography>
          This action will suspend <strong>{adItem.name}</strong> Ad Item.
        </Typography>
      ),
      confirmButtonProps: {
        label: 'Yes, Disable',
        onClick: () => {
          adItemService
            .updateAdItemStatus({
              id: adItem.id ?? '',
              status: StatusType.Inactive,
            })
            .then(() => {
              handleConfirmSuccess?.();
            })
            .catch(err => {
              logger.error(err);
            });
        },
      },
      rejectButtonProps: {
        label: 'Cancel',
      },
    });
  };

  const onViewClick = (adItem: UnifiedAdItem) => {
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_BASE,
      query: {
        campaignId: adItem.campaignId,
        adItemId: adItem.id,
      },
    });
  };

  return { handleAdItemEdit, onStatusClick, onSuspendClick, onViewClick };
};
