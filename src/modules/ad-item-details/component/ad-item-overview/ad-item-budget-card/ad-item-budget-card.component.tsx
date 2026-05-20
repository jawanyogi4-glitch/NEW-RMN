import { useState } from 'react';
import { Button, carterColors, CarterDrawer, Tooltip, Typography } from 'shyftlabs-dsl';
import { AdItem, StatusType } from 'types';
import { useRouter } from 'next/router';
import { AlertTriangleIcon, WalletIcon, TableProperties } from '@/lib/icons';
import { useAdItemHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import { getBudgetConsumptionWarning, numericHelper } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import AdItemLedger from '../../ad-item-ledger/ad-item-ledger.component';
import styles from './ad-item-budget-card.module.scss';
import CircularProgressGraph from './circular-progress-graph/circular-progress-graph.component';

const BudgetCard: React.FC = () => {
  const { adItem, canEditAdItem } = useAdItemDetailsView();
  const router = useRouter();
  const { permission } = useUser();
  const { enableLedger } = useFeatureFlag();
  const { handleAdItemEdit } = useAdItemHelper();
  const hasWalletAssigned = !!adItem?.walletId;
  const isRedirectable = adItem?.walletId && !permission?.WALLET.noAccess;
  const adSpent = Number(adItem?.adSpent ?? 0);
  const totalBudget = Number(adItem?.totalBudget ?? 0);
  const availableBudget = totalBudget - adSpent;
  const percentageSpend = ((adSpent * 100) / totalBudget || 0).toFixed(0) || 0;
  const budgetWarning = getBudgetConsumptionWarning(adItem);
  const [isLedgerOpen, setIsLedgerOpen] = useState<boolean>(false);

  const handleWalletClick = () => {
    if (!isRedirectable) {
      return;
    }
    router.push(`${ROUTES.WALLET.BASE}/${adItem?.walletId}`);
  };

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Ad Item Budget
        </Typography>
        {hasWalletAssigned && (
          <div className={styles.wallet_icon_container}>
            {enableLedger && (
              <Tooltip title="View Ledger">
                <TableProperties onClick={() => setIsLedgerOpen(true)} color={carterColors['brand-500']} />
              </Tooltip>
            )}
            <Tooltip title={adItem?.walletName}>
              <WalletIcon onClick={handleWalletClick} color={carterColors['brand-500']} />
            </Tooltip>
          </div>
        )}
      </div>
      {hasWalletAssigned ? (
        <div className={styles.wallet_assigned}>
          <div className={styles.graph_container}>
            <CircularProgressGraph percent={percentageSpend} />
          </div>
          <div className={styles.info_container}>
            <div>
              <Typography variant="caption-medium" color={carterColors['text-600']}>
                Remaining Budget:
              </Typography>
              <div className={styles.available_item}>
                <Tooltip
                  title={numericHelper(availableBudget, {
                    append: '$',
                    appendPosition: 'start',
                    forceTrim: true,
                    trimTo: 5,
                    includeZero: true,
                  })}
                >
                  <section>
                    <Typography variant="subtitle-semibold" color={carterColors['text-900']}>
                      {numericHelper(availableBudget, {
                        append: '$',
                        appendPosition: 'start',
                        trimTo: 5,
                        shorten: true,
                        includeZero: true,
                      })}
                    </Typography>
                  </section>
                </Tooltip>
                {!!budgetWarning && (
                  <Tooltip title={budgetWarning} variant="warning">
                    <AlertTriangleIcon fill={carterColors['yellow-500']} color={carterColors.white} />
                  </Tooltip>
                )}
              </div>
            </div>
            <Tooltip
              title={numericHelper(adItem?.totalBudget as number, {
                append: '$',
                appendPosition: 'start',
                forceTrim: true,
                trimTo: 5,
              })}
            >
              <section>
                <Typography variant="body-semibold" color={carterColors['text-600']}>
                  Total:{' '}
                  {numericHelper(adItem?.totalBudget as number, {
                    append: '$',
                    appendPosition: 'start',
                    trimTo: 5,
                    shorten: true,
                  })}
                </Typography>
              </section>
            </Tooltip>
          </div>
        </div>
      ) : (
        <div className={styles.no_wallet_assigned}>
          <Typography variant="body-medium" color={carterColors['text-500']}>
            No Wallet Assigned
          </Typography>
          {canEditAdItem && (
            <Button
              variant="text-only"
              disabled={adItem?.status === StatusType.Pending}
              label="Attach Wallet"
              size="small"
              onClick={() => handleAdItemEdit(adItem as AdItem, { validate: true, section: 'budget' })}
            />
          )}
        </div>
      )}
      <CarterDrawer
        open={isLedgerOpen}
        onClose={() => setIsLedgerOpen(false)}
        anchor="right"
        headerProps={{
          title: 'Ad Item Ledger',
        }}
      >
        <AdItemLedger adItem={adItem as AdItem} availableBalance={availableBudget} />
      </CarterDrawer>
    </div>
  );
};

export default BudgetCard;
