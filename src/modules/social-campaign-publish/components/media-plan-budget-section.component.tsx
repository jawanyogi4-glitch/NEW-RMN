import React, { useMemo } from 'react';
import { Tooltip } from 'shyftlabs-dsl';
import {
  DspChannelResponse,
  HierarchicalMediaPlanSaveResult,
  MediaPlanDspBudgetAllocationInput,
  StatusType,
} from 'types';
import useSWR from 'swr';
import { Badge, Button, Card, carterColors, Table, Typography } from 'carter-dsl';
import { BotMessageSquare, ChevronUp, ChevronDown, Pencil } from 'lucide-react';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import { showAlert } from '@/redux/actions';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { getOffsiteChannelBrandColor } from '@/common/offsite.helper';
import { budgetDivideByHundred } from '@/common/social.helper';
import styles from '../styles/media-plan-budget-section.module.scss';
import { getMinimumBudgetMessage } from '../helpers/media-plan-helper';
import { getBudgetDistributionColumns, mapBudgetDistributionRows } from '../helpers/media-plan-overview.helper';
import { BudgetDistributionBar } from './budget-distribution-bar/budget-distribution-bar.component';
import MediaPlanChartSlider from './media-plan-range-slider/range-slider';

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
  const [showTable, setShowTable] = React.useState(true);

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

  const generateDspConfig = (dspChannels: DspChannelResponse['content']) => {
    return dspChannels?.reduce((config, channel) => {
      if (!channel?.code) return config;
      return {
        ...config,
        [channel.code]: {
          label: channel?.name || '',
          color: getOffsiteChannelBrandColor(channel.code),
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

  const mediaPlanId = mediaPlan?.mediaPlan?.id;
  const { data: budgetDistribution, mutate: budgetDistributionMutation } = useSWR(
    mediaPlanId ? { key: 'media-budget-distribution', mediaPlanId } : null,
    ({ mediaPlanId: id }) => mediaPlanService.getMediaBudgetDistribution({ mediaPlanId: id }, { silent: true }),
  );

  const budgetTableData = useMemo(() => {
    const overview = budgetDistribution?.overview;
    const colorMap = Object.fromEntries(
      Object.entries(dspConfig as Record<string, { color: string }>).map(([k, v]) => [k, v.color]),
    );
    const totalBudget = overview?.totalBudget != null ? Number(overview.totalBudget) : null;
    return mapBudgetDistributionRows(
      (overview?.channels ?? []).filter((ch): ch is NonNullable<typeof ch> => ch != null),
      colorMap,
      totalBudget,
    );
  }, [budgetDistribution, dspConfig]);

  const budgetColumns = useMemo(() => getBudgetDistributionColumns(), []);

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
    mediaPlan?.mediaPlan?.status === 'PUBLISHED' ||
    mediaPlan?.mediaPlan?.status === 'RETRY_PENDING';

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
        budgetDistributionMutation(); //to recall budget distribution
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
    <Card className={styles.budget_container}>
      <div className={styles.budget_header}>
        <div className={styles.budget_header_text_wrapper}>
          <div className={styles.budget_header_text}>
            <Typography variant="body-strong">Budget Breakdown</Typography>
            <Badge status="brand" icon={<BotMessageSquare />}>
              AI-optimized
            </Badge>
          </div>
          <Typography variant="label-default" color={carterColors['neutral-700']}>
            Budget is split across each channel and its campaigns. Segments in the bar are grouped by channel; Goal CPM
            and Bid Strategy are generated per campaign.
          </Typography>
        </div>
        <div className={styles.budget_button_wrapper}>
          {!showBudgetDistribution && mediaPlan?.mediaPlan?.status?.toUpperCase()?.trim() !== 'INACTIVE' && (
            <Tooltip
              title={
                disableBudgetUpdate ? 'Budget distribution not available' : 'Edit budget distribution across platforms'
              }
            >
              <div>
                <Button
                  variant="secondary"
                  onClick={manageBudgetDistribution}
                  aria-label="Edit budget distribution"
                  startIcon={<Pencil />}
                  disabled={disableBudgetUpdate}
                >
                  Modify Budget
                </Button>
              </div>
            </Tooltip>
          )}
          <Button
            variant="secondary"
            onClick={() => setShowTable(prev => !prev)}
            startIcon={showTable ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          />
        </div>
      </div>
      <BudgetDistributionBar data={config} />
      {showBudgetDistribution && (
        <MediaPlanChartSlider
          minBudgetMsg={minBudgetMsg}
          segments={config}
          onSave={handleSave}
          onCancel={manageBudgetDistribution}
        />
      )}
      {showTable && (
        <Table
          data={budgetTableData}
          columns={budgetColumns}
          hidePagination
          rowExpansion={{
            variant: 'subRows',
            accentColor: row => row.original.color,
          }}
          fallback={{
            title: 'No budget data available',
            description: 'Budget distribution details will appear here once available.',
          }}
        />
      )}
    </Card>
  );
};

export default MediaPlanBudgetSection;
