import React, { useMemo } from 'react';
import { Typography, Button, carterColors, Tooltip, MediaPlanChartSlider } from 'shyftlabs-dsl';
import {
  DspChannelResponse,
  HierarchicalMediaPlanSaveResult,
  MediaPlanDspBudgetAllocationInput,
  StatusType,
} from 'types';
import useSWR from 'swr';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import { showAlert } from '@/redux/actions';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { budgetDivideByHundred } from '@/common/social.helper';
import styles from '../styles/publish-media-plan.module.scss';
import { getMinimumBudgetMessage } from '../helpers/media-plan-helper';
import { BudgetDistributionBar } from './budget-distribution-bar/budget-distribution-bar.component';

type MediaPlanBudgetSegment = {
  label: string;
  color: string;
  floorBudgetCents: number;
  value: number;
  amount: number;
  key: string;
  dspCode: string;
  logo?: string;
};

interface IMediaPlanBudgetSection {
  mediaPlan?: HierarchicalMediaPlanSaveResult;
  mediaPlanRefetch: () => void;
  onBudgetUpdate?: () => void;
}

const MediaPlanBudgetSection: React.FC<IMediaPlanBudgetSection> = ({ mediaPlan, mediaPlanRefetch, onBudgetUpdate }) => {
  const [showBudgetDistribution, setShowBudgetDistribution] = React.useState(false);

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
    setShowBudgetDistribution(!showBudgetDistribution);
  };

  const mediaPlanService = useMemo(() => new UnifiedMediaPlanService(), []);

  /**
   * One slider/bar segment per DSP code (sums budgets for duplicate dspCode campaigns).
   * updateMediaPlan requires a single allocation per dspCode — no duplicate dspCode rows.
   */
  const config = useMemo((): MediaPlanBudgetSegment[] => {
    const campaigns = mediaPlan?.campaigns ?? [];

    const validCampaigns = campaigns.filter(
      (campaign): campaign is typeof campaign & { dspCode: string; totalBudget: number; id: string } =>
        !!campaign?.dspCode &&
        !!campaign?.id &&
        (dspConfig as Record<string, any>)[campaign.dspCode] &&
        campaign?.totalBudget !== undefined &&
        campaign?.totalBudget !== null,
    );

    const dspOrder: string[] = [];
    const byDsp = new Map<string, (typeof validCampaigns)[number][]>();
    for (const c of validCampaigns) {
      if (!byDsp.has(c.dspCode)) {
        dspOrder.push(c.dspCode);
        byDsp.set(c.dspCode, []);
      }
      byDsp.get(c.dspCode)!.push(c);
    }

    const segments = dspOrder.map(dspCode => {
      const groupCampaigns = byDsp.get(dspCode)!;
      const dspInfo = (dspConfig as Record<string, any>)[dspCode];
      const totalBudgetCents = groupCampaigns.reduce((sum, c) => sum + Number(c.totalBudget || 0), 0);
      const actualAmount = Number(budgetDivideByHundred(totalBudgetCents).toFixed(2));

      return {
        label: dspInfo.label,
        color: dspInfo.color,
        floorBudgetCents: dspInfo?.floorBudgetCents ?? 20,
        value: 0,
        amount: actualAmount,
        key: dspInfo.key,
        dspCode,
        logo: dspInfo.logoUrl ?? undefined,
      };
    });

    const totalAmount = segments.reduce((sum, s) => sum + s.amount, 0);
    if (segments.length && totalAmount > 0) {
      const exactValues = segments.map(s => (s.amount / totalAmount) * 100);
      const floorValues = exactValues.map(Math.floor);
      const remainder = 100 - floorValues.reduce((sum, v) => sum + v, 0);
      const indices = exactValues
        .map((v, i) => ({ i, frac: v - Math.floor(v) }))
        .sort((a, b) => b.frac - a.frac)
        .map(x => x.i);
      segments.forEach((s, i) => {
        s.value = floorValues[i];
      });
      for (let r = 0; r < remainder; r++) {
        segments[indices[r]].value += 1;
      }
    }

    return segments;
  }, [mediaPlan?.campaigns, dspConfig]);
  const disableBudgetUpdate =
    config.length === 1 ||
    mediaPlan?.mediaPlan?.status === StatusType.Completed ||
    mediaPlan?.mediaPlan?.status === 'EXPIRED' ||
    mediaPlan?.mediaPlan?.status === 'PUBLISHED';

  const handleSave = async (values: number[]) => {
    try {
      const allocations: MediaPlanDspBudgetAllocationInput[] = config.map((segment, index) => ({
        dspCode: segment.dspCode,
        amountCents: Number(values[index] || 0),
      }));

      const response = await mediaPlanService.updateMediaPlan({
        mediaPlanId: mediaPlan?.mediaPlan?.id || '',
        allocations,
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
      setShowBudgetDistribution(false);
    }
  };

  const minBudgetMsg = useMemo(() => getMinimumBudgetMessage(config), [config]);

  return (
    <div className={styles.budget_container}>
      <div className={styles.budget_header}>
        <div className={styles.budget_header_text}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Budget Distribution
          </Typography>
          <Typography variant="caption-medium" color={carterColors['text-600']}>
            Your Ad Budget is optimized automatically as per the channels you selected. You can still choose to edit the
            distribution as per your objective.
          </Typography>
        </div>
        {!showBudgetDistribution && (
          <Tooltip
            title={
              disableBudgetUpdate ? 'Budget distribution not available' : 'Edit budget distribution across platforms'
            }
          >
            <div>
              <Button
                size="small"
                variant="tertiary"
                label="Modify Budget"
                onClick={manageBudgetDistribution}
                aria-label="Edit budget distribution"
                disabled={disableBudgetUpdate}
              />
            </div>
          </Tooltip>
        )}
      </div>
      {/* <div className={styles.budget_constraint_note}>
        <Info size={14} color={carterColors['brand-600']} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <Typography variant="caption-medium" color={carterColors['text-700']}>
            {minBudgetMsg}
          </Typography>
        </div>
      </div> */}
      <BudgetDistributionBar data={config} />
      {showBudgetDistribution && (
        <MediaPlanChartSlider
          minBudgetMsg={minBudgetMsg}
          segments={config}
          onSave={handleSave}
          onCancel={manageBudgetDistribution}
        />
      )}
    </div>
  );
};

export default MediaPlanBudgetSection;
