import React from 'react';
import { Typography, carterColors } from 'carter-dsl';
import { WalletHistoryType } from 'types';
import { fundType, numericHelper } from '@/common/helpers';
import { AlertTriangleIcon, ClockIcon } from '@/lib/icons';
import { RMNToolTip } from '../tooltip';
import styles from './positive-negative-status.module.scss';

type IProps = {
  value: string;
  variant: string;
  activityType: WalletHistoryType;
};

const NegativePositiveHandler: React.FC<IProps> = (props: IProps) => {
  const { value, activityType, variant } = props;
  const isPending = activityType === WalletHistoryType.WalletFundsAllocatedWithLegalContractPending;
  const isDenied = [
    WalletHistoryType.WalletFundsAllocatedWithLegalContractDenied,
    WalletHistoryType.WalletFundsDenied,
  ].includes(activityType);
  const isPaymentFailed = activityType === WalletHistoryType.WalletAddFundsWithCreditCardFailed;
  const isDebit = variant === fundType.debit || Number(value) < 0;
  const normalizedVariant = variant.toLowerCase();

  const amountColor = (() => {
    if (isDenied) return carterColors['red-200'];
    if (isPending) return carterColors['text-secondary'];
    if (isDebit || normalizedVariant === 'credit_failed') return carterColors['red-500'];
    return carterColors['green-500'];
  })();

  const formattedAmount = numericHelper(Math.abs(Number(value)), {
    append: '$',
    trimTo: 5,
    includeZero: true,
  });

  return (
    <div className={styles.container}>
      <Typography variant="body-medium" color={amountColor}>
        {!!value && !isDenied && (isDebit ? '-' : '+')}
        {formattedAmount}
      </Typography>
      {(isPending || isDenied || isPaymentFailed) && (
        <RMNToolTip
          title={isPending ? 'Pending Approval' : isPaymentFailed ? 'Credit Card Payment Failed' : 'Approval Denied'}
        >
          <span className={styles.status_icon}>
            {isPending ? (
              <ClockIcon size={18} color={carterColors['text-secondary']} />
            ) : (
              <AlertTriangleIcon size={18} color={carterColors['red-500']} />
            )}
          </span>
        </RMNToolTip>
      )}
    </div>
  );
};

export default NegativePositiveHandler;
