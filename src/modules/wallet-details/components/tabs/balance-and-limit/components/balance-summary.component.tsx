import { Callout, Typography, carterColors } from 'carter-dsl';
import { useMemo } from 'react';
import { WalletBalanceSummary } from 'types';
import type { BalanceRowVariant } from '../helpers/balance-and-limit.helper';
import { getBalanceRows } from '../helpers/balance-and-limit.helper';
import styles from '../balance-and-limit.module.scss';

type BalanceSummaryProps = {
  balanceSummary: WalletBalanceSummary;
};

const getRowColors = (variant: BalanceRowVariant = 'default') => {
  switch (variant) {
    case 'total':
      return { label: carterColors['neutral-700'], value: carterColors['brand-800'] };
    case 'fee':
      return { label: carterColors['orange-700'], value: carterColors['orange-700'] };
    case 'available':
      return { label: carterColors['green-700'], value: carterColors['green-700'] };
    default:
      return { label: carterColors['text-tertiary'], value: carterColors['text-tertiary'] };
  }
};

const BalanceSummary = ({ balanceSummary }: BalanceSummaryProps) => {
  const balanceRows = useMemo(() => getBalanceRows(balanceSummary), [balanceSummary]);

  return (
    <div className={`${styles.card} ${styles.balance_card}`}>
      <div className={styles.balance_rows}>
        {balanceRows.map(row => {
          const colors = getRowColors(row.variant);
          return (
            <div key={row.label} className={styles.balance_row} data-variant={row.variant ?? 'default'}>
              <Typography variant="label-default" color={colors.label}>
                {row.label}
              </Typography>
              <Typography
                variant={row.variant === 'total' ? 'body-strong' : 'body-default'}
                color={colors.value}
                className={styles.balance_value}
              >
                {row.value}
              </Typography>
            </div>
          );
        })}
      </div>
      {balanceSummary.infoText && (
        <>
          <div className={styles.balance_spacer} />
          <div className={styles.callout_wrapper}>
            <Callout title="Platform fee & reserve" description={balanceSummary.infoText} />
          </div>
        </>
      )}
    </div>
  );
};

export default BalanceSummary;
