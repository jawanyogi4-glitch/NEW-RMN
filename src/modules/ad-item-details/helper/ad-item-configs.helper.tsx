import { TargetingSourceType } from 'types';
import { carterColors, Tooltip, Typography } from 'shyftlabs-dsl';
import { InfoIcon } from 'lucide-react';
import { TargetingChipOption } from '@/modules/creatives/helper/use-creative-details-drawer.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import styles from '../component/ad-item-configs/ad-item-configs.module.scss';

export const useAdItemConfigsHelper = () => {
  const { enableBidMultiplier } = useFeatureFlag();

  const getTargetingChipLabel = (item: TargetingChipOption) => {
    const label = (
      <Typography trimLength={30} color={carterColors['brand-600']}>
        {item.value}
      </Typography>
    );

    if (!enableBidMultiplier || item.bidMultiplier == null) {
      return label;
    }

    return (
      <span className={styles.bid_multiplier_chip}>
        {label}
        <Tooltip
          title={
            <div className={styles.bid_multiplier_tooltip}>
              <Typography variant="caption-regular">{item.value}</Typography>
              <div className={styles.bid_multiplier_info_container}>
                <Typography variant="body-medium" color={carterColors['text-600']}>
                  Bid Multiplier
                </Typography>
                <Typography variant="body-semibold" color={carterColors['green-700']}>
                  {item.bidMultiplier != null ? `${Number.parseFloat(String(item.bidMultiplier))}X` : undefined}
                </Typography>
              </div>
            </div>
          }
        >
          <span className={styles.bid_multiplier_info_icon}>
            <InfoIcon size={14} />
          </span>
        </Tooltip>
      </span>
    );
  };

  const targetingChipsCommonProps = {
    getLabel: getTargetingChipLabel,
    aiGenerated: (item: TargetingChipOption) => item.targetingSourceType === TargetingSourceType.Auto,
    fallback: '--' as const,
  };

  return {
    targetingChipsCommonProps,
  };
};
