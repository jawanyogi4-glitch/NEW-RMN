import React from 'react';
import { Typography } from 'carter-dsl';
import { formatCurrency } from '@/common/helpers';
import { InfoIcon } from '@/lib/icons';
import styles from '../styles/wallet-fee-summary.module.scss';

interface WalletFeeSummaryProps {
  platformFees?: number | null;
  mediaFees?: number | null;
  feeReserveHeld?: number | null;
}

const WalletFeeSummary: React.FC<WalletFeeSummaryProps> = ({ platformFees, mediaFees, feeReserveHeld }) => {
  const feeItems = [
    {
      label: 'Platform Fees charged',
      value: formatCurrency(platformFees ?? undefined),
      valueClassName: styles.platform,
    },
    {
      label: 'Media Fees charged',
      value: formatCurrency(mediaFees ?? undefined),
      valueClassName: styles.media,
    },
    {
      label: 'Fee reserve held',
      value: formatCurrency(feeReserveHeld ?? undefined),
      valueClassName: styles.reserve,
    },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.title_section}>
        <span className={styles.icon}>
          <InfoIcon size={18} />
        </span>
        <Typography variant="body-medium" className={styles.title}>
          Fee Summary
        </Typography>
      </div>
      <div className={styles.divider} />
      <div className={styles.stats_row}>
        {feeItems.map((item, index) => (
          <React.Fragment key={item.label}>
            {index > 0 && <div className={styles.divider} />}
            <div className={styles.fee_item}>
              <Typography variant="label-default" className={styles.label}>
                {item.label}
              </Typography>
              <Typography variant="body-strong" className={`${styles.value} ${item.valueClassName}`}>
                {item.value}
              </Typography>
            </div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default WalletFeeSummary;
