import { useMemo } from 'react';
import { useRouter } from 'next/router';
import { AdItem, Maybe, UnifiedAdItem, UnifiedCampaign, StatusType, UnifiedCreative } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import useCampaignWarning from '@/contexts/campaign-warning/campaign-warning.hook';
import logger from '@/common/logger';
import ROUTES from '@/common/routes';
import { ACTIVE_STATUS_TYPE } from '@/common/picker-options';
import { showDialog } from '@/redux/actions';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';

export const CAMPAIGN_WARNING_TITLES = {
  RESUBMIT_REQUEST: `There's already a pending request under this campaign. Submitting a new Ad Item now will resend a new request.`,
  EDIT_CAMPAIGN: `There's already a Pending Request under this Campaign. Editing now will re-send a new Request.`,
  EDIT_AD_ITEM: `There's already a Pending Request under this Campaign. Editing this Ad Item now will re-send a new Request.`,
  EDIT_CREATIVE: `There's already a Pending Request under this Campaign. Editing this Creative now will re-send a new Request.`,
};

export const isDuplicateAllowed = (parentStatus: StatusType, ownStatus: StatusType) => {
  return (
    [StatusType.Draft, StatusType.Active, StatusType.Pending, StatusType.Denied, StatusType.Paused].includes(
      parentStatus,
    ) || ![StatusType.Inactive, StatusType.Completed].includes(ownStatus)
  );
};

export const getStatusWithLiveFilter = (
  status: Maybe<StatusType> | 'all' | ACTIVE_STATUS_TYPE,
): {
  statuses?: Maybe<StatusType[]>;
  isLive?: boolean;
} => {
  const isLiveType = [ACTIVE_STATUS_TYPE.Online, ACTIVE_STATUS_TYPE.Offline].includes(status as ACTIVE_STATUS_TYPE);
  return {
    statuses: isLiveType ? [StatusType.Active] : status && status !== 'all' ? [status as StatusType] : undefined,
    isLive: undefined,
    ...(isLiveType && {
      isLive: ACTIVE_STATUS_TYPE.Online === status,
    }),
  };
};

export const getUnifiedCampaignStatusWithAllFilter = (
  status: Maybe<StatusType> | 'all' | ACTIVE_STATUS_TYPE | StatusType[],
): {
  statuses?: Maybe<StatusType[]>;
} => {
  if (status?.toString().toLowerCase() === 'all') {
    return {
      statuses: [StatusType.Draft, StatusType.Pending, StatusType.Active, StatusType.Denied, StatusType.Paused],
    };
  }

  if (Array.isArray(status)) {
    const validStatuses = status.filter(s =>
      [StatusType.Draft, StatusType.Paused, StatusType.Active, StatusType.Pending, StatusType.Denied].includes(s),
    );
    return {
      statuses: validStatuses.length > 0 ? validStatuses : undefined,
    };
  }
  const validStatuses = [StatusType.Draft, StatusType.Paused, StatusType.Active, StatusType.Pending, StatusType.Denied];

  if (validStatuses.includes(status as StatusType)) {
    return {
      statuses: [status as StatusType],
    };
  }
  return {
    statuses: undefined,
  };
};

export const getSocialStatusFilter = (statusId?: string, fallback?: Array<Record<'label' | 'value', string>>) => {
  if (!statusId) {
    return fallback?.map(item => item.value);
  }
  return statusId.split(',');
};

export const getCampaignJourneyLabels = (
  activeStep: number,
  journey: 'campaign' | 'ad-item' | 'creative',
  config: { isAutoGenerateCreative?: boolean } = {},
) => {
  let title = '';
  let nextButton = '';
  let saveButton = '';
  if (journey === 'campaign') {
    title = activeStep === 0 ? 'Add New Campaign' : activeStep === 1 ? 'Add New Ad Item' : 'Add New Creative';

    saveButton =
      activeStep === 0
        ? 'Save as Draft'
        : activeStep === 1
        ? config.isAutoGenerateCreative
          ? 'Save Ad Item and Generate Creatives'
          : 'Save Ad Item and Exit'
        : '';
    nextButton =
      activeStep === 0 ? 'Save & Next - Add Ad Item' : activeStep === 1 ? 'Save & Next - Add Creative' : 'Submit';
  }
  if (journey === 'ad-item') {
    title = activeStep === 0 ? 'Add New Ad Item' : 'Add New Creative';
    saveButton =
      activeStep === 0
        ? config.isAutoGenerateCreative
          ? 'Save Ad Item and Generate Creatives'
          : 'Save Ad Item and Exit'
        : '';
    nextButton = activeStep === 0 ? 'Save & Next - Add Creative' : 'Submit';
  }
  return {
    title,
    nextButton,
    saveButton,
  };
};

export const CAMPAIGN_FORM_STEPS = {
  CAMPAIGN: ['Campaigns', 'Ad Items', 'Creatives'],
  AD_ITEM: ['Ad Items', 'Creatives'],
};

export const useCampaignNavHelper = () => {
  const router = useRouter();
  const { showConfirmationDialog } = useCampaignWarning();
  const campaignService = useMemo(() => new UnifiedCampaignService(), []);

  const handleSocialCampaignEdit = (campaign?: Maybe<UnifiedCampaign>, config = { validate: true }) => {
    const campaignId = campaign?.id;
    if (campaign?.status === StatusType.Pending && config.validate) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.EDIT_CAMPAIGN,
        confirmHandler: () => {
          router.push({
            pathname: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_EDIT,
            query: {
              campaignId,
            },
          });
        },
      });
      return;
    }
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_EDIT,
      query: {
        campaignId,
      },
    });
  };

  const handleSocialCampaignStatusUpdate = (campaign: UnifiedCampaign, handleConfirmSuccess?: () => void) => {
    const isActive = campaign.status === StatusType.Active;
    showDialog({
      title: isActive ? 'Pause Campaign ?' : 'Resume Campaign ?',
      variant: isActive ? 'warning' : 'info',
      description: (
        <Typography>
          This action will {isActive ? 'pause' : 'resume'} <strong>{campaign.name}</strong> Campaign.
        </Typography>
      ),
      confirmButtonProps: {
        label: `Yes, ${isActive ? 'Pause' : 'Resume'}`,
        'data-testid': `${isActive ? 'campaign-confirm-pause-button' : 'campaign-confirm-resume-button'}`,
        onClick: () => {
          campaignService
            .updateUnifiedCampaignStatus({
              id: campaign.id as string,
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
      },
    });
  };

  const handleAdItemEdit = (adItem: AdItem, config = { validate: true }) => {
    if (adItem?.status === StatusType.Pending && config.validate) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.EDIT_AD_ITEM,
        confirmHandler: () => {
          router.push({
            pathname: ROUTES.AD_ITEM.EDIT,
            query: {
              campaignId: adItem.campaignId,
              adItemId: adItem.id,
            },
          });
        },
      });
      return;
    }
    router.push({
      pathname: ROUTES.AD_ITEM.EDIT,
      query: {
        campaignId: adItem.campaignId,
        adItemId: adItem.id,
      },
    });
  };

  const handleSocialCreativeEdit = (
    creative: UnifiedCreative,
    adItemId: string,
    config: { validate?: boolean; campaignId?: string } = { validate: true },
  ) => {
    const editQuery = {
      adItemId,
      creativeId: creative.id,
      ...(config.campaignId ? { campaignId: config.campaignId } : {}),
    };
    if (creative?.status === StatusType.Pending && config.validate) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.EDIT_CREATIVE,
        confirmHandler: () => {
          router.push({
            pathname: ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_EDIT,
            query: editQuery,
          });
        },
      });
      return;
    }
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_EDIT,
      query: editQuery,
    });
  };

  return {
    handleSocialCampaignEdit,
    handleSocialCampaignStatusUpdate,
    handleAdItemEdit,
    handleSocialCreativeEdit,
  };
};

export const useSocialAdItemHelper = () => {
  const router = useRouter();
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const { showConfirmationDialog } = useCampaignWarning();

  const handleSocialAdItemEdit = (adItem: UnifiedAdItem, config = { validate: true }) => {
    if (adItem?.status === StatusType.Pending && config.validate) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.EDIT_AD_ITEM,
        confirmHandler: () => {
          router.push({
            pathname: ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_EDIT,
            query: {
              campaignId: adItem.campaignId,
              adItemId: adItem.id,
            },
          });
        },
      });
      return;
    }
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

  const onSocialAdItemViewClick = (adItem: UnifiedAdItem) => {
    router.push({
      pathname: ROUTES.AD_ITEM.VIEW,
      query: {
        campaignId: adItem.campaignId,
        adItemId: adItem.id,
      },
    });
  };

  return { handleSocialAdItemEdit, onStatusClick, onSuspendClick, onSocialAdItemViewClick };
};

type TGetAdItemOptionsConfig = {
  onEditClick: (row: UnifiedAdItem) => void;
  onStatusClick: (row: UnifiedAdItem, handleConfirmSuccess?: () => void) => void;
  onSuspendClick: (row: UnifiedAdItem, handleConfirmSuccess?: () => void) => void;
  onViewClick: (row: UnifiedAdItem) => void;
  hasEditPermission?: boolean;
};

export const getAdItemOptionsSocialCampaign = (row: UnifiedAdItem, config: TGetAdItemOptionsConfig) => {
  const { hasEditPermission, onEditClick, onStatusClick, onSuspendClick } = config;
  const isNotActionable = [StatusType.Pending].includes(row.status as StatusType);
  if (isNotActionable || !hasEditPermission) {
    return [];
  }
  const options: any[] = [];
  if (![StatusType.Inactive, StatusType.Completed].includes(row.status as StatusType)) {
    options.push({
      label: 'Edit Ad Item',
      apply: (label: string) => <Typography color={carterColors['links-blue']}>{label}</Typography>,
      onClick: () => onEditClick(row),
    });
    if ([StatusType.Active, StatusType.Paused].includes(row.status as StatusType)) {
      options.push({
        label: row.status === StatusType.Active ? 'Pause Ad Item' : 'Resume Ad Item',
        onClick: () => onStatusClick(row),
        apply: (label: string) => (
          <Typography color={row.status === StatusType.Active ? carterColors['yellow-700'] : carterColors['green-700']}>
            {label}
          </Typography>
        ),
      });
    }
    if (row.status !== StatusType.Inactive) {
      options.push({
        label: 'Disable Ad Item',
        apply: (label: string) => <Typography color={carterColors['red-700']}>{label}</Typography>,
        onClick: () => onSuspendClick(row),
      });
    }
  }

  return options;
};

export const useCreativeHelper = () => {
  const router = useRouter();
  const creativeService = useMemo(() => new UnifiedCreativeService(), []);
  const { showConfirmationDialog } = useCampaignWarning();

  const handleCreativeEdit = (
    creative: UnifiedCreative,
    config: { validate?: boolean; campaignId?: string } = { validate: true },
  ) => {
    const editQuery = {
      adItemId: creative.adItemId,
      creativeId: creative.id,
      ...(config.campaignId ? { campaignId: config.campaignId } : {}),
    };
    if (creative?.status === StatusType.Pending && config.validate) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.EDIT_CREATIVE,
        confirmHandler: () => {
          router.push({
            pathname: ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_EDIT,
            query: editQuery,
          });
        },
      });
      return;
    }
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_EDIT,
      query: editQuery,
    });
  };

  const onSuspendClick = (creative: UnifiedCreative, handleConfirmSuccess?: () => void) => {
    showDialog({
      title: 'Disable Creative ?',
      description: `This action will suspend ${creative.name} creative.`,
      variant: 'danger',
      confirmButtonProps: {
        title: 'Yes, Disable',
        onClick: () =>
          creativeService
            .archiveUnifiedCreative({
              id: creative.id ?? '',
            })
            .then(() => {
              handleConfirmSuccess?.();
            })
            .catch(err => {
              logger.error(err);
            }),
      },
      rejectButtonProps: {
        title: 'Cancel',
      },
    });
  };

  const onStatusClick = (creative: UnifiedCreative, handleConfirmSuccess?: () => void) => {
    const isActive = creative.status === StatusType.Active;
    showDialog({
      title: isActive ? 'Pause Creative ?' : 'Resume Creative ?',
      variant: isActive ? 'warning' : 'active',
      description: `This action will ${isActive ? 'pause' : 'resume'} ${creative.name} Creative.`,
      confirmButtonProps: {
        title: `Yes, ${isActive ? 'Pause' : 'Resume'}`,
        onClick: () =>
          creativeService
            .updateUnifiedCreativeStatus({
              id: creative.id ?? '',
              status: isActive ? StatusType.Paused : StatusType.Active,
            })
            .then(() => {
              handleConfirmSuccess?.();
            })
            .catch(err => {
              logger.error(err);
            }),
      },
      rejectButtonProps: {
        title: 'Cancel',
      },
    });
  };

  return {
    onSuspendClick,
    onStatusClick,
    handleCreativeEdit,
  };
};

type TGetCreativeOptionsConfig = {
  onEditClick: (
    creative: UnifiedCreative,
    config?: {
      validate: boolean;
    },
  ) => void;
  onStatusClick: (row: UnifiedCreative) => void;
  onSuspendClick: (row: UnifiedCreative) => void;
  onViewDetailsClick?: (row: UnifiedCreative) => void;
  hasEditPermission?: boolean;
};

export const getCreativeOptionsSocialCampaign = (row: UnifiedCreative, config: TGetCreativeOptionsConfig) => {
  const { hasEditPermission, onEditClick, onStatusClick, onSuspendClick, onViewDetailsClick } = config;
  const isNotActionable = [StatusType.Pending].includes(row.status as StatusType);
  if (isNotActionable || !hasEditPermission) {
    return [];
  }
  const options: any[] = [];
  if ([StatusType.Inactive, StatusType.Completed].includes(row.status as StatusType)) {
    options.push({
      label: 'View Creative',
      onClick: () => onViewDetailsClick?.(row),
      apply: (label: string) => <Typography>{label}</Typography>,
    });
  } else {
    options.push({
      label: 'Edit Creative',
      apply: (label: string) => <Typography color={carterColors['links-blue']}>{label}</Typography>,
      onClick: () => onEditClick(row),
    });
    if ([StatusType.Active, StatusType.Paused].includes(row.status as StatusType)) {
      options.push({
        label: row.status === StatusType.Active ? 'Pause Creative' : 'Resume Creative',
        onClick: () => onStatusClick(row),
        apply: (label: string) => (
          <Typography color={row.status === StatusType.Active ? carterColors['yellow-700'] : carterColors['green-700']}>
            {label}
          </Typography>
        ),
      });
    }
    if (row.status !== StatusType.Inactive) {
      options.push({
        label: 'Disable Creative',
        apply: (label: string) => <Typography color={carterColors['red-700']}>{label}</Typography>,
        onClick: () => onSuspendClick(row),
      });
    }
  }
  return options;
};
