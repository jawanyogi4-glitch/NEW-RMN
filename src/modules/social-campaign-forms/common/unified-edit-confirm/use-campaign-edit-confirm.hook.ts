import { useCallback, useMemo, useState } from 'react';
import {
  UnifiedAdItem,
  UnifiedAdItemBudgetDateUpdateInput,
  UnifiedCampaign,
  UnifiedCampaignInput,
} from 'types';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import { budgetMultiplyByHundred } from '@/common/social.helper';
import logger from '@/common/logger';
import { UnifiedCampaignFormInput } from '../../campaign/helper/campaign-form.type';
import {
  hasBudgetChanged,
  haveDatesChanged,
  mapUnifiedAdItemToConfirmItem,
  mergeAdItemUpdates,
} from './unified-edit-confirm.helper';
import {
  CampaignBudgetModalConfirmPayload,
  CampaignDateModalConfirmPayload,
  UnifiedEditConfirmAdItem,
} from './unified-edit-confirm.types';

type PendingCampaignSubmit = {
  formValues: UnifiedCampaignFormInput;
  dateUpdates: UnifiedAdItemBudgetDateUpdateInput[];
  budgetUpdates: UnifiedAdItemBudgetDateUpdateInput[];
};

type UseCampaignEditConfirmArgs = {
  campaign?: UnifiedCampaign;
  campaignId: string;
  timeZone: string;
  persistCampaign: (campaign: UnifiedCampaignInput) => Promise<boolean>;
  /** When false, date/budget confirm modals are skipped and campaign saves directly. */
  editConfirmEnabled?: boolean;
};

export const useCampaignEditConfirm = ({
  campaign,
  campaignId,
  timeZone,
  persistCampaign,
  editConfirmEnabled = false,
}: UseCampaignEditConfirmArgs) => {
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const [adItems, setAdItems] = useState<UnifiedEditConfirmAdItem[]>([]);
  const [isLoadingAdItems, setIsLoadingAdItems] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [showDateModal, setShowDateModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [pending, setPending] = useState<PendingCampaignSubmit | null>(null);

  const fetchAdItems = useCallback(async () => {
    setIsLoadingAdItems(true);
    try {
      const response = await adItemService.getAdItems({
        page: 1,
        pageSize: 200,
        sort: '-updatedAt',
        filters: { campaignId },
      });
      const content = (response?.data?.getUnifiedAdItems?.content ?? []) as UnifiedAdItem[];
      setAdItems(content.map(mapUnifiedAdItemToConfirmItem));
      return content.map(mapUnifiedAdItemToConfirmItem);
    } catch (error) {
      logger.error(error);
      setAdItems([]);
      return [];
    } finally {
      setIsLoadingAdItems(false);
    }
  }, [adItemService, campaignId]);

  const buildCampaignPayload = useCallback(
    (formValues: UnifiedCampaignFormInput): UnifiedCampaignInput => {
      const { ownerName: _ownerName, userType: _userType, campaignAllottedBudget: _cab, id: _id,
        campaignTotalBudget: _ctb, campaignWalletId: _cwId, ...rest } =
        formValues;
      return {
        ...rest,
        totalBudget: budgetMultiplyByHundred(formValues.totalBudget),
        startDate: DateUtils.getStartDateInUTC(formValues.startDate, timeZone),
        endDate: DateUtils.getEndDateInUTC(formValues.endDate, timeZone),
      } as UnifiedCampaignInput;
    },
    [timeZone],
  );

  const finalizeSubmit = useCallback(
    async (state: PendingCampaignSubmit) => {
      setIsConfirming(true);
      try {
        const campaignPayload = buildCampaignPayload(state.formValues);
        const ok = await persistCampaign(campaignPayload);
        if (!ok) return false;

        const merged = mergeAdItemUpdates(state.dateUpdates, state.budgetUpdates);
        if (merged.length > 0) {
          await adItemService.bulkUpdateUnifiedAdItemBudgetAndDates({
            campaignId,
            adItems: merged,
          });
        }
        return true;
      } catch (error) {
        logger.error(error);
        return false;
      } finally {
        setIsConfirming(false);
        setShowDateModal(false);
        setShowBudgetModal(false);
        setPending(null);
      }
    },
    [adItemService, buildCampaignPayload, campaignId, persistCampaign],
  );

  const beginSubmit = useCallback(
    async (formValues: UnifiedCampaignFormInput) => {
      const datesChanged = haveDatesChanged(
        formValues.startDate,
        formValues.endDate,
        campaign?.startDate,
        campaign?.endDate,
      );
      const budgetChanged = hasBudgetChanged(formValues.totalBudget, campaign?.totalBudget);

      if (!datesChanged && !budgetChanged) {
        const ok = await persistCampaign(buildCampaignPayload(formValues));
        return ok;
      }

      if (!editConfirmEnabled) {
        const ok = await persistCampaign(buildCampaignPayload(formValues));
        return ok;
      }

      await fetchAdItems();
      const base: PendingCampaignSubmit = {
        formValues,
        dateUpdates: [],
        budgetUpdates: [],
      };
      setPending(base);

      if (datesChanged) {
        setShowDateModal(true);
        return false;
      }

      setShowBudgetModal(true);
      return false;
    },
    [buildCampaignPayload, campaign, editConfirmEnabled, fetchAdItems, persistCampaign],
  );

  const handleDateConfirm = useCallback(
    async (payload: CampaignDateModalConfirmPayload) => {
      if (!pending) return false;
      const nextPending: PendingCampaignSubmit = {
        ...pending,
        formValues: {
          ...pending.formValues,
          startDate: payload.startDate,
          endDate: payload.endDate,
        },
        dateUpdates: payload.adItemUpdates,
      };
      setPending(nextPending);
      setShowDateModal(false);

      const budgetChanged = hasBudgetChanged(nextPending.formValues.totalBudget, campaign?.totalBudget);
      if (budgetChanged) {
        setShowBudgetModal(true);
        return false;
      }
      return finalizeSubmit(nextPending);
    },
    [campaign?.totalBudget, finalizeSubmit, pending],
  );

  const handleBudgetConfirm = useCallback(
    async (payload: CampaignBudgetModalConfirmPayload) => {
      if (!pending) return false;
      const nextPending: PendingCampaignSubmit = {
        ...pending,
        budgetUpdates: payload.adItemUpdates,
      };
      setPending(nextPending);
      return finalizeSubmit(nextPending);
    },
    [finalizeSubmit, pending],
  );

  const handleCancel = useCallback(() => {
    setShowDateModal(false);
    setShowBudgetModal(false);
    setPending(null);
  }, []);

  return {
    adItems,
    isLoadingAdItems,
    isConfirming,
    showDateModal,
    showBudgetModal,
    pending,
    beginSubmit,
    handleDateConfirm,
    handleBudgetConfirm,
    handleCancel,
  };
};
