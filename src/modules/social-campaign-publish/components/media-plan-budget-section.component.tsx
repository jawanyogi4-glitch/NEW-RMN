import React, { useMemo, useRef } from 'react';
import { Typography, Button, carterColors, Tooltip, BudgetPieChartSliderRef, CarterRangeSlider } from 'shyftlabs-dsl';
import { Dialog, DialogContent } from '@mui/material';
import {
  DspChannelResponse,
  HierarchicalMediaPlanSaveResult,
  MediaPlanDspBudgetAllocationInput,
  StatusType,
} from 'types';
import useSWR from 'swr';
import { DollarSign, Info } from 'lucide-react';
import { SquarePenIcon } from '@/lib/icons';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import { showAlert } from '@/redux/actions';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import DuplicateDialogHeader from '@/modules/campaigns/submodule/common/duplicate-dialog-header/duplicate-dialog-header.component';
import { budgetDivideByHundred } from '@/common/social.helper';
import styles from '../styles/publish-media-plan.module.scss';
import { getMinimumBudgetMessage } from '../helpers/media-plan-helper';
import { BudgetDistributionBar } from './budget-distribution-bar/budget-distribution-bar.component';

interface IMediaPlanBudgetSection {
  mediaPlan?: HierarchicalMediaPlanSaveResult;
  mediaPlanRefetch: () => void;
  onBudgetUpdate?: () => void;
}

const MediaPlanBudgetSection: React.FC<IMediaPlanBudgetSection> = ({ mediaPlan, mediaPlanRefetch, onBudgetUpdate }) => {
  const [open, setOpen] = React.useState(false);
  const budgetSliderRef = useRef<BudgetPieChartSliderRef>(null);

  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);
  const { data: dspData } = useSWR(
    { key: 'dsp-channels' },
    () =>
      dspChannelsService.getDSPChannels({
        page: 1,
        pageSize: 20,
        filters: {},
        sort: '',
      }),
    { revalidateOnFocus: false },
  );

  const getBrandColor = (code: string | undefined | null) => {
    const brandColors = {
      META_ADS: '#438FF4',
      META_FACEBOOK: '#1877F2',
      META_INSTAGRAM: '#E1306C',
      YAHOO_DSP: '#9355FE',
      GOOGLE_ADS: '#4285F4',
      DV360: '#4285F4',
      SNAPCHAT: '#FFE135',
      PINTEREST: '#E60023',
      TIKTOK: '#69C9DF',
      TRADE_DESK: '#FF4500',
    } as const;

    if (!code) return '#6B7280';
    return brandColors[code as keyof typeof brandColors] || '#6B7280';
  };

  const generateDspConfig = (dspChannels: DspChannelResponse['content']) => {
    return dspChannels?.reduce((config, channel) => {
      if (!channel?.code) return config;
      return {
        ...config,
        [channel.code]: {
          label: channel?.name || '',
          color: getBrandColor(channel.code),
          key: channel.code.toLowerCase().replace(/_/g, ''),
          logoUrl: channel?.logoUrl,
          isEnabled: channel?.isEnabled,
          isActive: channel?.isActive,
          information: channel?.information,
          floorBudgetCents: channel?.defaultConfig?.metadata?.floorBudgetCents || 20,
        },
      };
    }, {});
  };

  const dspConfig = useMemo(() => generateDspConfig(dspData?.content) || {}, [dspData?.content]);
  const manageBudgetDistribution = () => {
    setOpen(true);
  };

  const mediaPlanService = useMemo(() => new UnifiedMediaPlanService(), []);

  const handleClose = () => {
    setOpen(false);
  };

  /**
   * Builds configuration array for budget distribution slider
   */
  const config = useMemo(() => {
    const campaigns = mediaPlan?.campaigns ?? [];

    const validCampaigns = campaigns.filter(
      (campaign): campaign is typeof campaign & { dspCode: string; totalBudget: number } =>
        !!campaign?.dspCode &&
        (dspConfig as Record<string, any>)[campaign.dspCode] &&
        campaign?.totalBudget !== undefined &&
        campaign?.totalBudget !== null,
    );
    const segments = validCampaigns.map(campaign => {
      const dspInfo = (dspConfig as Record<string, any>)[campaign.dspCode];
      const actualAmount = Number(budgetDivideByHundred(campaign.totalBudget).toFixed(2));
      // const actualAmount = campaign.totalBudget;

      return {
        label: dspInfo.label,
        color: dspInfo.color,
        floorBudgetCents: dspInfo?.floorBudgetCents,
        value: 0, // Temporary value, will be recalculated
        amount: actualAmount,
        key: dspInfo.key,
        dspCode: campaign.dspCode,
        logo: dspInfo.logoUrl,
      };
    });
    const totalAmount = segments.reduce((sum, s) => sum + s.amount, 0);
    if (segments.length) {
      segments[0].value =
        100 -
        segments.slice(1).reduce((sum, s, i) => {
          segments[i + 1].value = Math.floor((s.amount / totalAmount) * 100);
          return sum + segments[i + 1].value;
        }, 0);
    }

    return segments;
  }, [mediaPlan?.campaigns, dspConfig]);
  const disableBudgetUpdate = config.length === 1 || mediaPlan?.mediaPlan?.status === StatusType.Completed;

  const handleSave = async (values: number[]) => {
    try {
      const campaigns = mediaPlan?.campaigns ?? [];
      const validCampaigns = campaigns.filter(
        (campaign): campaign is typeof campaign & { dspCode: string } =>
          !!campaign?.dspCode && (dspConfig as Record<string, any>)[campaign.dspCode],
      );

      const allocations = validCampaigns.map((campaign, index) => ({
        dspCode: campaign.dspCode,
        amountCents: Number(values[index] || 0),
      }));

      const response = await mediaPlanService.updateMediaPlan({
        mediaPlanId: mediaPlan?.mediaPlan?.id || '',
        allocations: allocations as unknown as MediaPlanDspBudgetAllocationInput[],
      });

      if (response?.mediaPlan?.id) {
        showAlert({ title: 'Budget Distribution Updated Successfully!', variant: 'success' });
        mediaPlanRefetch();

        if (onBudgetUpdate) {
          onBudgetUpdate();
        }
      }
    } catch (_error) {
      showAlert({ title: 'Failed to update budget distribution', variant: 'danger' });
    } finally {
      handleClose();
    }
  };

  const handleSaveClick = () => {
    if (budgetSliderRef.current) {
      budgetSliderRef.current.saveCurrentValues();
    }
  };

  const minBudgetMsg = useMemo(() => getMinimumBudgetMessage(config), [config]);

  return (
    <div className={styles.budget_container}>
      <div className={styles.budget_constraint_note}>
        <Info size={14} color={carterColors['brand-600']} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <Typography variant="caption-medium" color={carterColors['text-700']}>
            {minBudgetMsg}
          </Typography>
        </div>
      </div>
      <div className={styles.budget_header}>
        <div className={styles.budget_header_text}>
          <Typography variant="body-large-semibold">Budget Distribution</Typography>
          <Typography variant="caption-regular">
            Your Ad Budget is optimized automatically as per the channels you selected. You can still choose to edit the
            distribution as per your objective.
          </Typography>
        </div>
        <Tooltip
          title={
            disableBudgetUpdate ? 'Budget distribution not available' : 'Edit budget distribution across platforms'
          }
        >
          <div>
            <Button
              size="small"
              variant="tertiary"
              icon={<SquarePenIcon size={16} />}
              onClick={manageBudgetDistribution}
              aria-label="Edit budget distribution"
              disabled={disableBudgetUpdate}
            />
          </div>
        </Tooltip>
      </div>
      <BudgetDistributionBar data={config} />

      <Dialog
        onClose={handleClose}
        open={open}
        fullWidth
        maxWidth="md"
        aria-labelledby="budget-dialog-title"
        aria-describedby="budget-dialog-description"
      >
        <DuplicateDialogHeader
          title="Select Bulk Distribution"
          subtitle="Allocate your budget across platforms"
          icon={<DollarSign size={24} color={carterColors['brand-700']} />}
          ActionComponent={
            <>
              <Button label="Cancel" size="small" variant="text-only" onClick={() => setOpen(false)} />
              <Button label="Save" size="small" onClick={handleSaveClick} />
            </>
          }
        />

        <DialogContent
          id="budget-dialog-description"
          sx={{
            paddingTop: 0,
            '&.MuiDialogContent-root': {
              paddingTop: '12px !important',
            },
          }}
        >
          <CarterRangeSlider ref={budgetSliderRef} minBudgetMsg={minBudgetMsg} segments={config} onSave={handleSave} />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MediaPlanBudgetSection;
