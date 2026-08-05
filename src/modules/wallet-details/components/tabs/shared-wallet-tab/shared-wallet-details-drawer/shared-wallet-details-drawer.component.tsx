import { useMemo } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { Button, Card, Chip, NumericDisplay, Tabs, Typography, carterColors, defineTabs } from 'carter-dsl';
import { DATE_FORMAT } from '@/common/constants';
import { toTitleCase } from '@/common/helpers';
import useDateParser from '@/common/hooks/data-parser.hook';
import ROUTES from '@/common/routes';
import { Skeleton } from '@/lib/material-ui';
import WalletService from '@/services/wallet/wallet.service';
import { getStatusChipIntent } from './helpers/shared-wallet-details-drawer.helper';
import SharedWalletLinkedAdItemsTab from './tabs/shared-wallet-linked-ad-items-tab.component';
import SharedWalletTransactionLogsTab from './tabs/shared-wallet-transaction-logs-tab.component';
import styles from './shared-wallet-details-drawer.module.scss';

interface ISharedWalletDetailsDrawer {
  sharedWalletId: string;
  showParentWalletRedirection?: boolean;
}

const META_SKELETON_KEYS = ['id', 'status', 'created-by', 'created-on', 'last-used'] as const;

const SharedWalletDetailsSkeleton = () => (
  <div className={styles.container}>
    <Card className={styles.info_card}>
      <div className={styles.meta_grid}>
        {META_SKELETON_KEYS.map(key => (
          <div key={key} className={styles.meta_field}>
            <Skeleton variant="rounded" width={72} height={14} animation="wave" />
            <div className={styles.meta_value}>
              <Skeleton variant="rounded" width={100} height={18} animation="wave" />
            </div>
          </div>
        ))}
      </div>
      <div className={styles.balance_card}>
        <div className={styles.balance_field}>
          <Skeleton variant="rounded" width={100} height={14} animation="wave" />
          <Skeleton variant="rounded" width={140} height={18} animation="wave" />
        </div>
        <div className={styles.balance_field}>
          <Skeleton variant="rounded" width={130} height={14} animation="wave" />
          <Skeleton variant="rounded" width={140} height={18} animation="wave" />
          <Skeleton variant="rounded" width={110} height={14} animation="wave" />
        </div>
      </div>
    </Card>
    <div className={styles.tabs_section}>
      <div className={styles.tabs_skeleton}>
        <Skeleton variant="rounded" width={120} height={36} animation="wave" />
        <Skeleton variant="rounded" width={140} height={36} animation="wave" />
      </div>
      <Skeleton variant="rounded" width="100%" height={220} animation="wave" />
    </div>
  </div>
);

const SharedWalletDetailsDrawer: React.FC<ISharedWalletDetailsDrawer> = ({
  sharedWalletId,
  showParentWalletRedirection = false,
}) => {
  const router = useRouter();
  const { getParsedDate } = useDateParser();
  const walletService = useMemo(() => new WalletService(), []);

  const { data, isLoading } = useSWR(
    sharedWalletId ? { key: 'shared-wallet-details', sharedWalletId } : null,
    payload => walletService.getSharedWalletById({ id: payload.sharedWalletId }, { silent: true }),
  );

  const walletData = data?.sharedWalletById;

  const tabs = useMemo(
    () =>
      defineTabs([
        {
          label: 'Linked Ad Item',
          value: 'linked-ad-item',
          content: SharedWalletLinkedAdItemsTab,
          contentProps: {
            data: walletData?.adItemsMapping ?? [],
          },
        },
        {
          label: 'Transactions Log',
          value: 'transactions-log',
          content: SharedWalletTransactionLogsTab,
          contentProps: {
            sharedWalletId,
          },
        },
      ]),
    [walletData?.adItemsMapping, sharedWalletId],
  );

  if (isLoading || !data) {
    return <SharedWalletDetailsSkeleton />;
  }

  const metaFields = [
    {
      label: 'Shared Wallet ID',
      value: (
        <Typography variant="body-strong" color={carterColors['neutral-800']}>
          {walletData?.id ?? '--'}
        </Typography>
      ),
    },
    {
      label: 'Status',
      value: walletData?.status ? (
        <Chip label={toTitleCase(walletData.status)} intent={getStatusChipIntent(walletData.status)} size="small" />
      ) : (
        '--'
      ),
    },
    {
      label: 'Created By',
      value: (
        <Typography variant="body-strong" color={carterColors['neutral-800']}>
          {walletData?.ownerName ?? '--'}
        </Typography>
      ),
    },
    {
      label: 'Created on',
      value: (
        <Typography variant="body-strong" color={carterColors['neutral-800']}>
          {getParsedDate(walletData?.createdAt, DATE_FORMAT.MMM_DD_YYYY_HH_MM) || '--'}
        </Typography>
      ),
    },
    {
      label: 'Last used',
      value: (
        <Typography variant="body-strong" color={carterColors['neutral-800']}>
          {getParsedDate(walletData?.updatedAt, DATE_FORMAT.MMM_DD_YYYY_HH_MM) || '--'}
        </Typography>
      ),
    },
  ];

  return (
    <div className={styles.container}>
      <Card className={styles.info_card}>
        <div className={styles.meta_grid}>
          {metaFields.map(field => (
            <div key={field.label} className={styles.meta_field}>
              <Typography variant="label-small" color={carterColors['neutral-500']}>
                {field.label}
              </Typography>
              <div className={styles.meta_value}>{field.value}</div>
            </div>
          ))}
        </div>
        <div className={styles.balance_card}>
          <div className={styles.balance_field}>
            <Typography variant="label-small" color={carterColors['neutral-700']}>
              Available Balance
            </Typography>
            <span className={styles.numeric_value}>
              <NumericDisplay
                value={walletData?.availableBudget}
                fallback="$0"
                trimTo={2}
                showTooltip
                variant="body-strong"
                color={carterColors['neutral-900']}
              />
            </span>
          </div>
          <div className={styles.balance_field}>
            <Typography variant="label-small" color={carterColors['neutral-700']}>
              Total Ad Spend/ Total Fund
            </Typography>
            <span className={styles.numeric_value}>
              <NumericDisplay
                value={walletData?.adSpent}
                fallback="$0"
                trimTo={2}
                showTooltip
                variant="body-strong"
                color={carterColors['neutral-900']}
              />
            </span>
            <span className={styles.numeric_value}>
              <NumericDisplay
                value={walletData?.totalBudget}
                fallback="$0"
                trimTo={2}
                showTooltip
                variant="label-small"
                color={carterColors['green-700']}
              />
            </span>
          </div>
        </div>
      </Card>

      <div className={styles.tabs_section}>
        {showParentWalletRedirection && (
          <div className={styles.parent_wallet_action}>
            <Button
              variant="tertiary"
              size="small"
              onClick={() => router.push(`${ROUTES.WALLET.BASE}/${walletData?.walletId}`)}
            >
              View Parent Wallet
            </Button>
          </div>
        )}
        <Tabs tabs={tabs} />
      </div>
    </div>
  );
};

export default SharedWalletDetailsDrawer;
