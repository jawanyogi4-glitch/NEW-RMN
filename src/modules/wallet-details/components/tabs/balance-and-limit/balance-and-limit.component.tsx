import { Accordion, Callout, Typography, carterColors } from 'carter-dsl';
import { useMemo } from 'react';
import useSWR from 'swr';
import { Wallet, WalletBalanceSummary, WalletFundingSource, WalletPaymentMethod } from 'types';
import { BookCheck, InfoIcon as Info, WalletMinimal } from '@/lib/icons';
import WalletService from '@/services/wallet/wallet.service';
import BalanceAndLimitSkeleton from './components/balance-and-limit-skeleton.component';
import BalanceSummary from './components/balance-summary.component';
import ChannelSpendLimits from './components/channel-spend-limits.component';
import FundingSource from './components/funding-source.component';
import styles from './balance-and-limit.module.scss';

const BalanceAndLimit = ({ walletId, wallet }: { walletId: string; wallet?: Wallet }) => {
  const walletService = useMemo(() => new WalletService(), []);

  const { isLoading, data } = useSWR(walletId ? { key: 'balance-and-limit', walletId } : undefined, payload =>
    walletService.getBalanceAndLimit({ walletId: payload.walletId }, { silent: true }),
  );

  const walletBalanceData = data?.walletBalanceAndLimit;

  const paymentMethod = wallet?.paymentMethod;

  const channelLimits = walletBalanceData?.perChannelSpendLimits ?? [];

  return (
    <div className={styles.container}>
      <Accordion icon={<Info />} label="How fees are calculated" defaultOpen variant="filled">
        <div className={styles.accordion_content}>
          <div className={styles.accordion_content_item}>
            <div className={styles.item_header}>
              <BookCheck color={carterColors['brand-800']} />
              <Typography variant="heading-medium" color={carterColors['brand-800']}>
                Budget Rules
              </Typography>
            </div>
            {walletBalanceData?.budgetRules?.map(item => (
              <Callout key={item.title} title={item.title} description={item.description} />
            ))}
          </div>
          <div className={styles.accordion_content_separator} />
          <div className={styles.accordion_content_item}>
            <div className={styles.item_header}>
              <WalletMinimal color={carterColors['brand-800']} />
              <Typography variant="heading-medium" color={carterColors['brand-800']}>
                Available Balance
              </Typography>
            </div>
            {walletBalanceData?.seatRules?.map(item => (
              <Callout key={item.title} title={item.title} description={item.description} />
            ))}
          </div>
        </div>
      </Accordion>

      {isLoading ? (
        <BalanceAndLimitSkeleton />
      ) : (
        <div className={styles.info_container}>
          <div className={styles.balance_container}>
            <FundingSource
              fundingSource={walletBalanceData?.fundingSource as WalletFundingSource}
              paymentMethod={paymentMethod as WalletPaymentMethod}
            />
            <BalanceSummary balanceSummary={walletBalanceData?.balanceSummary as WalletBalanceSummary} />
          </div>
          <ChannelSpendLimits channels={channelLimits} infoText={walletBalanceData?.perChannelSpendLimitInfo} />
        </div>
      )}
    </div>
  );
};

export default BalanceAndLimit;
