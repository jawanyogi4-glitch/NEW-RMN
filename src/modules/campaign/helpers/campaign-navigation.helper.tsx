import { useMemo } from 'react';
import { useRouter } from 'next/router';
import { AdItem, Campaign, Creative, Maybe, StatusType } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import useCampaignWarning from '@/contexts/campaign-warning/campaign-warning.hook';
import AdItemService from '@/services/ad-item/ad-item.service';
import logger from '@/common/logger';
import CreativeService from '@/services/creative/creative.service';
import CampaignService from '@/services/campaign/campaign.service';
import { CopyIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import { ACTIVE_STATUS_TYPE } from '@/common/picker-options';
import { showDialog } from '@/redux/actions';
import { isCampaignActionAllowed } from '@/common/helpers';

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
  const isUnderReviewType = [ACTIVE_STATUS_TYPE.UnderReview].includes(status as ACTIVE_STATUS_TYPE);
  return {
    statuses:
      isLiveType || isUnderReviewType
        ? [StatusType.Active]
        : status && status !== 'all'
        ? [status as StatusType]
        : undefined,
    isLive: undefined,
    ...(isLiveType && {
      isLive: ACTIVE_STATUS_TYPE.Online === status,
    }),
    ...(isUnderReviewType && {
      underReview: ACTIVE_STATUS_TYPE.UnderReview === status,
    }),
  };
};

export const getStatusWithPauseFilter = (
  status: Maybe<StatusType> | 'all' | ACTIVE_STATUS_TYPE,
): {
  statuses?: Maybe<StatusType[]>;
  isLive?: boolean;
} => {
  const isLiveType = [ACTIVE_STATUS_TYPE.Online, ACTIVE_STATUS_TYPE.Offline].includes(status as ACTIVE_STATUS_TYPE);
  return {
    statuses: isLiveType ? [StatusType.Paused] : status && status !== 'all' ? [status as StatusType] : undefined,
    isLive: undefined,
    ...(isLiveType && {
      isLive: ACTIVE_STATUS_TYPE.Online === status,
    }),
  };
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
        ? 'Save Campaign and Exit'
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

export const getSocialCampaignJourneyLabels = (
  activeStep: number,
  journey: 'campaign' | 'ad-item' | 'creative',
  isEdit?: boolean,
  config: { isAutoGenerateCreative?: boolean } = {},
) => {
  let title = '';
  let nextButton = '';
  let saveButton = '';

  if (journey === 'campaign') {
    // Campaign journey titles
    title = isEdit
      ? activeStep === 0
        ? 'Edit Campaign'
        : activeStep === 1
        ? 'Edit Ad Item'
        : 'Edit Creative'
      : activeStep === 0
      ? 'Add New Campaign'
      : activeStep === 1
      ? 'Add New Ad Item'
      : 'Add New Creative';

    // Campaign journey save buttons
    if (activeStep === 0) {
      saveButton = isEdit ? 'Update Campaign and Exit' : 'Save Campaign and Exit';
    } else if (activeStep === 1) {
      saveButton = isEdit
        ? config.isAutoGenerateCreative
          ? 'Update Ad Item and Generate Creatives'
          : 'Update Ad Item and Exit'
        : config.isAutoGenerateCreative
        ? 'Save Ad Item and Generate Creatives'
        : 'Save Ad Item and Exit';
    } else {
      saveButton = '';
    }

    // Campaign journey next/submit buttons
    if (activeStep === 0) {
      nextButton = isEdit ? 'Update & Next - Edit Ad Item' : 'Save & Next - Add Ad Item';
    } else if (activeStep === 1) {
      nextButton = isEdit ? 'Update & Next - Edit Creative' : 'Save & Next - Add Creative';
    } else {
      nextButton = isEdit ? 'Update' : 'Submit';
    }
  }

  if (journey === 'ad-item') {
    // For ad-item journey, step=1 means we're creating an ad item (step 1 of the overall campaign)
    // Ad Item journey titles - step 1 is ad item, step 2 is creative
    title = isEdit
      ? activeStep === 1
        ? 'Edit Ad Item'
        : 'Edit Creative'
      : activeStep === 1
      ? 'Add New Ad Item'
      : 'Add New Creative';

    // Ad Item journey save buttons
    if (activeStep === 1) {
      saveButton = isEdit
        ? config.isAutoGenerateCreative
          ? 'Update Ad Item and Generate Creatives'
          : 'Update Ad Item and Exit'
        : config.isAutoGenerateCreative
        ? 'Save Ad Item and Generate Creatives'
        : 'Save Ad Item and Exit';
    } else {
      saveButton = '';
    }

    // Ad Item journey next/submit buttons
    if (activeStep === 1) {
      // When on step 1 (ad item step), next step is always creating a creative (not editing)
      // because creative doesn't exist yet in the journey flow
      nextButton = isEdit ? 'Update & Next - Add Creative' : 'Save & Next - Add Creative';
    } else {
      // Only when we're on step 2+ and have a creative, then we can update/edit it
      nextButton = isEdit ? 'Update' : 'Submit';
    }
  }

  if (journey === 'creative') {
    // Creative journey titles
    title = isEdit ? 'Edit Creative' : 'Add New Creative';

    // Creative journey has no save button (only submit)
    saveButton = '';

    // Creative journey submit button
    nextButton = isEdit ? 'Update Creative' : 'Submit Creative';
  }

  return {
    title,
    nextButton,
    saveButton,
  };
};

export const CAMPAIGN_FORM_STEPS = {
  CAMPAIGN: ['Campaign Details', 'Ad Items', 'Creatives'],
  AD_ITEM: ['Ad Items', 'Creatives'],
};

export const useCampaignNavHelper = () => {
  const router = useRouter();
  const { showConfirmationDialog } = useCampaignWarning();
  const campaignService = useMemo(() => new CampaignService(), []);

  const handleCampaignEdit = (campaign?: Maybe<Campaign>, config = { validate: true }) => {
    const campaignId = campaign?.id;
    if (campaign?.status === StatusType.Pending && config.validate) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.EDIT_CAMPAIGN,
        confirmHandler: () => {
          router.push({
            pathname: ROUTES.CAMPAIGN.EDIT,
            query: {
              campaignId,
            },
          });
        },
      });
      return;
    }
    router.push({
      pathname: ROUTES.CAMPAIGN.EDIT,
      query: {
        campaignId,
      },
    });
  };

  const handleCampaignStatusUpdate = (campaign: Campaign, handleConfirmSuccess?: () => void) => {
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
            .updateCampaignStatus({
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

  const handleAdItemEdit = (adItem: AdItem, config = { validate: true, section: undefined as string | undefined }) => {
    const query: any = {
      campaignId: adItem.campaignId,
      adItemId: adItem.id,
    };

    if (config.section) {
      query.section = config.section;
    }

    if (adItem?.status === StatusType.Pending && config.validate) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.EDIT_AD_ITEM,
        confirmHandler: () => {
          router.push({
            pathname: ROUTES.AD_ITEM.EDIT,
            query,
          });
        },
      });
      return;
    }
    router.push({
      pathname: ROUTES.AD_ITEM.EDIT,
      query,
    });
  };

  const handleCreativeEdit = (creative: Creative, campaignId: string, config = { validate: true }) => {
    if (creative?.status === StatusType.Pending && config.validate) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.EDIT_CREATIVE,
        confirmHandler: () => {
          router.push({
            pathname: ROUTES.CREATIVE.EDIT_CREATIVE,
            query: {
              campaignId,
              adItemId: creative.adItemId,
              creativeId: creative.id,
            },
          });
        },
      });
      return;
    }
    router.push({
      pathname: ROUTES.CREATIVE.EDIT_CREATIVE,
      query: {
        campaignId,
        adItemId: creative.adItemId,
        creativeId: creative.id,
      },
    });
  };

  return {
    handleCampaignEdit,
    handleCampaignStatusUpdate,
    handleAdItemEdit,
    handleCreativeEdit,
  };
};

export const useAdItemHelper = () => {
  const router = useRouter();
  const adItemService = useMemo(() => new AdItemService(), []);
  const { showConfirmationDialog } = useCampaignWarning();

  const handleAdItemEdit = (adItem: AdItem, config = { validate: true, section: undefined as string | undefined }) => {
    const query: any = {
      campaignId: adItem?.campaignId,
      adItemId: adItem?.id,
    };

    if (config.section) {
      query.section = config.section;
    }

    if (adItem?.status === StatusType.Pending && config.validate) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.EDIT_AD_ITEM,
        confirmHandler: () => {
          router.push({
            pathname: ROUTES.AD_ITEM.EDIT,
            query,
          });
        },
      });
      return;
    }
    router.push({
      pathname: ROUTES.AD_ITEM.EDIT,
      query,
    });
  };

  const onStatusClick = (adItem: AdItem, handleConfirmSuccess?: () => void) => {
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
            .updateAdItemStatus({ id: adItem.id as string, status: isActive ? StatusType.Paused : StatusType.Active })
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

  const onSuspendClick = (adItem: AdItem, handleConfirmSuccess?: () => void) => {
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
            .updateAdItemStatus({ id: adItem.id ?? '', status: StatusType.Inactive })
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

  const onViewClick = (adItem: AdItem) => {
    router.push({
      pathname: ROUTES.AD_ITEM.VIEW,
      query: {
        campaignId: adItem.campaignId,
        adItemId: adItem.id,
      },
    });
  };

  return { handleAdItemEdit, onStatusClick, onSuspendClick, onViewClick };
};

type TGetAdItemOptionsConfig = {
  onEditClick: (row: AdItem) => void;
  onDuplicateClick: (row: AdItem) => void;
  onStatusClick: (row: AdItem) => void;
  onSuspendClick: (row: AdItem) => void;
  onViewClick: (row: AdItem) => void;
  hasEditPermission?: boolean;
  isAdvertiser?: boolean;
};

export const getAdItemOptions = (row: AdItem, config: TGetAdItemOptionsConfig) => {
  const { hasEditPermission, onEditClick, onDuplicateClick, onStatusClick, onSuspendClick, onViewClick, isAdvertiser } =
    config;
  const isNotActionable =
    [StatusType.Pending].includes(row.status as StatusType) || (row.status === StatusType.Active && row.underReview);
  if (isNotActionable || !hasEditPermission) {
    return [];
  }
  const options: any[] = [];
  if ([StatusType.Inactive, StatusType.Completed].includes(row.status as StatusType)) {
    options.push({
      label: 'View Ad Item',
      onClick: () => onViewClick(row),
      apply: (label: string) => <Typography>{label}</Typography>,
    });
  } else {
    if (isCampaignActionAllowed(row, isAdvertiser)) {
      if (!row.underReview) {
        options.push({
          label: 'Edit Ad Item',
          apply: (label: string) => <Typography color={carterColors['links-blue']}>{label}</Typography>,
          onClick: () => onEditClick(row),
        });
      }
      if ([StatusType.Active, StatusType.Paused].includes(row.status as StatusType)) {
        options.push({
          label: row.status === StatusType.Active ? 'Pause Ad Item' : 'Resume Ad Item',
          onClick: () => onStatusClick(row),
          apply: (label: string) => (
            <Typography
              color={row.status === StatusType.Active ? carterColors['yellow-700'] : carterColors['green-700']}
            >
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
  }
  if (
    isDuplicateAllowed(row.campaignStatus as StatusType, row.status as StatusType) &&
    isCampaignActionAllowed(row, isAdvertiser)
  ) {
    options.splice(1, 0, {
      label: 'Duplicate Ad Item',
      apply: (label: string) => <Typography>{label}</Typography>,
      onClick: () => onDuplicateClick(row),
    });
  }
  return options;
};

export const useCreativeHelper = () => {
  const router = useRouter();
  const creativeService = useMemo(() => new CreativeService(), []);
  const { showConfirmationDialog } = useCampaignWarning();

  const handleCreativeEdit = (creative: Creative, campaignId: string, config = { validate: true }) => {
    if (creative?.status === StatusType.Pending && config.validate) {
      showConfirmationDialog({
        description: CAMPAIGN_WARNING_TITLES.EDIT_CREATIVE,
        confirmHandler: () => {
          router.push({
            pathname: ROUTES.CREATIVE.EDIT_CREATIVE,
            query: {
              campaignId,
              adItemId: creative.adItemId,
              creativeId: creative.id,
            },
          });
        },
      });
      return;
    }
    router.push({
      pathname: ROUTES.CREATIVE.EDIT_CREATIVE,
      query: {
        campaignId,
        adItemId: creative.adItemId,
        creativeId: creative.id,
      },
    });
  };

  const onSuspendClick = (creative: Creative, handleConfirmSuccess?: () => void) => {
    showDialog({
      title: 'Disable Creative ?',
      description: `This action will suspend ${creative.name} creative.`,
      variant: 'danger',
      confirmButtonProps: {
        title: 'Yes, Disable',
        onClick: () =>
          creativeService
            .updateCreativeStatus({ id: creative.id ?? '', status: StatusType.Inactive })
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

  const onStatusClick = (creative: Creative, handleConfirmSuccess?: () => void) => {
    const isActive = creative.status === StatusType.Active;
    showDialog({
      title: isActive ? 'Pause Creative ?' : 'Resume Creative ?',
      variant: isActive ? 'warning' : 'active',
      description: `This action will ${isActive ? 'pause' : 'resume'} ${creative.name} Creative.`,
      confirmButtonProps: {
        title: `Yes, ${isActive ? 'Pause' : 'Resume'}`,
        onClick: () =>
          creativeService
            .updateCreativeStatus({ id: creative.id ?? '', status: isActive ? StatusType.Paused : StatusType.Active })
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

  const onDuplicateClick = (creative: Creative, handleConfirmSuccess?: () => void) => {
    const creativeIds = creative.id ? creative.id.toString() : '';
    showDialog({
      title: 'Duplicate Creative',
      icon: () => <CopyIcon size={20} />,
      description: `The selected creative ${creative.name} will be duplicated with the same settings as per original one. Are you sure to proceed?`,
      confirmButtonProps: {
        title: `Yes, Proceed`,
        onClick: () =>
          creativeService
            .duplicateCreatives({ creativeIds: creativeIds ? [creativeIds] : [] })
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

  const onViewClick = (creative: Creative, campaignId: string) => {
    router.push({
      pathname: ROUTES.CREATIVE.VIEW_CREATIVE,
      query: {
        campaignId,
        adItemId: creative.adItemId,
        creativeId: creative.id,
      },
    });
  };

  return { onDuplicateClick, onSuspendClick, onStatusClick, handleCreativeEdit, onViewClick };
};

type TGetCreativeOptionsConfig = {
  onEditClick: (row: Creative) => void;
  onDuplicateClick: (row: Creative) => void;
  onStatusClick: (row: Creative) => void;
  onSuspendClick: (row: Creative) => void;
  onViewClick: (row: Creative) => void;
  hasEditPermission?: boolean;
  isAdvertiser?: boolean;
};

export const getCreativeOptions = (row: Creative, config: TGetCreativeOptionsConfig) => {
  const { hasEditPermission, onEditClick, onDuplicateClick, onStatusClick, onSuspendClick, onViewClick, isAdvertiser } =
    config;
  const isNotActionable =
    [StatusType.Pending].includes(row.status as StatusType) || (row.status === StatusType.Active && row.underReview);
  if (isNotActionable || !hasEditPermission) {
    return [];
  }
  const options: any[] = [];
  if ([StatusType.Inactive, StatusType.Completed].includes(row.status as StatusType)) {
    options.push({
      label: 'View Creative',
      onClick: () => onViewClick(row),
      apply: (label: string) => <Typography>{label}</Typography>,
    });
  } else {
    if (isCampaignActionAllowed(row, isAdvertiser)) {
      if (!row.underReview) {
        options.push({
          label: 'Edit Creative',
          apply: (label: string) => <Typography color={carterColors['links-blue']}>{label}</Typography>,
          onClick: () => onEditClick(row),
        });
      }
      if ([StatusType.Active, StatusType.Paused].includes(row.status as StatusType)) {
        options.push({
          label: row.status === StatusType.Active ? 'Pause Creative' : 'Resume Creative',
          onClick: () => onStatusClick(row),
          apply: (label: string) => (
            <Typography
              color={row.status === StatusType.Active ? carterColors['yellow-700'] : carterColors['green-700']}
            >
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
  }
  if (
    isDuplicateAllowed(row.adItemStatus as StatusType, row.status as StatusType) &&
    isCampaignActionAllowed(row, isAdvertiser)
  ) {
    options.splice(1, 0, {
      label: 'Duplicate Creative',
      apply: (label: string) => <Typography>{label}</Typography>,
      onClick: () => onDuplicateClick(row),
    });
  }
  return options;
};
