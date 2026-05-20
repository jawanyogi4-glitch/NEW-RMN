enum PerformanceTitle {
  ctr = 'CTR',
  roas = 'ROAS',
  cpm = 'CPM',
  cpc = 'CPC',
  winRate = 'Win Rate',
}

export type MetricKey = 'ctr' | 'roas' | 'cpm' | 'cpc' | 'winRate';

export interface MetricConfig {
  unit: '%' | '$';
  lowerIsBetter: boolean;
}

export interface MetricResult {
  currentValue: number;
  idealValue: number;
  trend: number;
  onTarget: boolean;
  unit: '%' | '$';
}

const METRIC_CONFIG: Record<MetricKey, MetricConfig> = {
  ctr: { unit: '%', lowerIsBetter: false },
  roas: { unit: '%', lowerIsBetter: false },
  cpm: { unit: '$', lowerIsBetter: true },
  cpc: { unit: '$', lowerIsBetter: true },
  winRate: { unit: '%', lowerIsBetter: false },
};

const IDEAL_VALUES: Record<MetricKey, number> = {
  ctr: 0.9,
  roas: 2.5,
  cpm: 10,
  cpc: 1.11,
  winRate: 24,
};

export function deriveWinRate(ctr: number): number {
  return ctr > 0 ? Math.min(ctr * 2.5, 100) : 0;
}

export function generateMetricStats(key: MetricKey, currentValue: number): MetricResult {
  const config = METRIC_CONFIG[key];
  const idealValue = IDEAL_VALUES[key];

  if (currentValue === 0) {
    return {
      currentValue: 0,
      idealValue,
      trend: 0,
      onTarget: true,
      unit: config.unit,
    };
  }

  // Calculate trend percentage based on difference between current and ideal
  const trendPercent = ((idealValue - currentValue) / currentValue) * 100;

  // Determine if on target based on whether current value meets ideal
  let onTarget: boolean;
  if (config.lowerIsBetter) {
    onTarget = currentValue <= idealValue;
  } else {
    onTarget = currentValue >= idealValue;
  }

  return {
    currentValue,
    idealValue: Math.round(idealValue * 100) / 100,
    trend: Math.round(trendPercent * 100) / 100,
    onTarget,
    unit: config.unit,
  };
}

/** Maps offsite campaign/ad-item API fields (ecpm/ecpc) to the shared metric inputs. */
export function offsiteRowToMetricInput(row: {
  ctr?: number | null;
  roas?: number | null;
  ecpm?: number | null;
  ecpc?: number | null;
}): { ctr: number; roas: number; cpm: number; cpc: number } {
  return {
    ctr: Number(row.ctr) || 0,
    roas: Number(row.roas) || 0,
    cpm: Number(row.ecpm) || 0,
    cpc: Number(row.ecpc) || 0,
  };
}

export function generateAllMetrics(backendData: { ctr: number; roas: number; cpm: number; cpc: number }) {
  const winRateValue = deriveWinRate(backendData.ctr);

  return {
    ctr: generateMetricStats('ctr', backendData.ctr),
    roas: generateMetricStats('roas', backendData.roas),
    cpm: generateMetricStats('cpm', backendData.cpm),
    cpc: generateMetricStats('cpc', backendData.cpc),
    winRate: generateMetricStats('winRate', winRateValue),
  };
}

export type OptimizationPerformanceCard =
  | {
      key: string;
      title: 'skeleton';
      value: string;
      growthPercentage: number;
      grow: number;
    }
  | {
      key: MetricKey;
      title: string;
      currentValue: number;
      growthPercentage: number;
      grow: number;
      idealValue: number;
      onTarget: boolean;
      unit: '%' | '$';
    };

const getPerformanceCards = (
  performance?: any,
  config: Partial<{ isLoading: boolean }> = {
    isLoading: false,
  },
): OptimizationPerformanceCard[] => {
  const { isLoading } = config;
  const cards: OptimizationPerformanceCard[] = [];
  if (isLoading) {
    return new Array(Object.keys(PerformanceTitle).length).fill('skeleton').map((item, index) => ({
      key: `${item}_${index}`,
      title: item as 'skeleton',
      value: '',
      growthPercentage: 0,
      grow: 0,
    }));
  }

  const metrics = generateAllMetrics({
    ctr: Number(performance?.ctr?.currentTotalValue) || 0,
    roas: Number(performance?.roas?.currentTotalValue) || 0,
    cpm: Number(performance?.cpm?.currentTotalValue) || 0,
    cpc: Number(performance?.cpc?.currentTotalValue) || 0,
  });

  const orderedKeys: MetricKey[] = ['ctr', 'roas', 'cpm', 'cpc', 'winRate'];

  orderedKeys.forEach(key => {
    const m = metrics[key];
    cards.push({
      key,
      title: PerformanceTitle[key],
      currentValue: m.currentValue,
      growthPercentage: m.trend,
      grow: Math.min(100, Math.max(8, Math.abs(m.trend) * 2)),
      idealValue: m.idealValue,
      onTarget: m.onTarget,
      unit: m.unit,
    });
  });
  return cards;
};

export const OptimizationTabHelper = {
  getPerformanceCards,
};
