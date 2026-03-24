import Image from 'next/image';
import { Maybe, OffsitePerformanceResponse, PeriodMetrics } from 'types';
import { useMemo, useState } from 'react';
import { numericHelper } from '@/common/helpers';
import ArrowPositive from '@/assets/images/social/arrowPositive.svg';
import DollarNegative from '@/assets/images/social/dollerNegative.svg';
import DollarPositive from '@/assets/images/social/dollarPositive.svg';
import EyeWarning from '@/assets/images/social/eyeWarning.svg';
import WalletNegative from '@/assets/images/social/walletNegative.svg';
import ArrowWarning from '@/assets/images/social/arrowWarning.svg';
import styles from '../styles/social-dashboard.module.scss';

enum PerformanceTitle {
  adRevenue = 'Ad Revenue',
  adSpend = 'Overall Ad Spend',
  totalImpressions = 'Impressions',
  totalClicks = 'Clicks',
  ctr = 'Click-through Rate',
  roas = 'ROAS',
}

type PerformanceCardType = {
  key: string;
  title: string;
  value?: string;
  growthPercentage?: number;
  icon?: React.ReactNode;
};

export const useSocialDashboardInfoHelper = ({
  performance,
  isLoading,
}: {
  performance?: Maybe<OffsitePerformanceResponse>;
  isLoading: boolean;
}) => {
  const [activeCard, setActiveCard] = useState<string>('adRevenue');

  const performanceCards = useMemo(() => {
    const cards: Array<PerformanceCardType> = [];
    if (isLoading) {
      return cards.concat(
        new Array(6).fill('skeleton').map((item, index) => ({ key: `${item}_${index}`, title: item })),
      );
    }
    cards.push({
      key: 'adRevenue',
      title: PerformanceTitle.adRevenue,
      value: numericHelper(performance?.adRevenue?.currentTotalValue ?? '', {
        defaultValue: `${performance?.adRevenue?.currentTotalValue ?? ''}`,
        append: '$',
        appendPosition: 'start',
      }),
      growthPercentage: performance?.adRevenue?.trend ?? 0,
      icon: <Image src={DollarPositive} alt="dlr_ps" className={styles.completed_image} />,
    });
    cards.push({
      key: 'overallAdSpend',
      title: PerformanceTitle.adSpend,
      value: numericHelper(performance?.overallAdSpend?.currentTotalValue ?? '', {
        defaultValue: `${performance?.overallAdSpend?.currentTotalValue ?? ''}`,
        append: '$',
        appendPosition: 'start',
      }),
      growthPercentage: performance?.overallAdSpend?.trend ?? 0,
      icon: <Image src={WalletNegative} alt="wallet_negative" className={styles.completed_image} />,
    });
    cards.push({
      key: 'totalImpressions',
      title: PerformanceTitle.totalImpressions,
      value: numericHelper(performance?.totalImpressions?.currentTotalValue ?? '', {
        defaultValue: `${performance?.totalImpressions?.currentTotalValue ?? ''}`,
      }),
      growthPercentage: performance?.totalImpressions?.trend ?? 0,
      icon: <Image src={EyeWarning} alt="eye_warning" className={styles.completed_image} />,
    });
    cards.push({
      key: 'totalClicks',
      title: PerformanceTitle.totalClicks,
      value: numericHelper(performance?.totalClicks?.currentTotalValue ?? '', {
        defaultValue: `${performance?.totalClicks?.currentTotalValue ?? ''}`,
      }),
      growthPercentage: performance?.totalClicks?.trend ?? 0,
      icon: <Image src={ArrowPositive} alt="arrow_positive" className={styles.completed_image} />,
    });
    cards.push({
      key: 'ctr',
      title: PerformanceTitle.ctr,
      value: numericHelper(performance?.ctr?.currentTotalValue ?? '', {
        defaultValue: `${performance?.ctr?.currentTotalValue ?? ''}`,
        append: '%',
        appendPosition: 'end',
      }),
      growthPercentage: performance?.ctr?.trend ?? 0,
      icon: <Image src={ArrowWarning} alt="arrow_warning" className={styles.completed_image} />,
    });
    cards.push({
      key: 'roas',
      title: PerformanceTitle.roas,
      value: numericHelper(performance?.roas?.currentTotalValue ?? '', {
        defaultValue: `${performance?.roas?.currentTotalValue ?? ''}`,
        append: '%',
        appendPosition: 'end',
      }),
      growthPercentage: performance?.roas?.trend ?? 0,
      icon: <Image src={DollarNegative} alt="arrow_positive" className={styles.completed_image} />,
    });

    return cards;
  }, [performance, isLoading]);

  const handleCardClick = (card: PerformanceCardType) => {
    setActiveCard(card.key);
  };

  const networkPerformance: PeriodMetrics = (performance as any)?.[activeCard];

  return {
    activeCard,
    performanceCards,
    handleCardClick,
    chartData: networkPerformance?.currentPeriodValues ?? [],
  };
};
