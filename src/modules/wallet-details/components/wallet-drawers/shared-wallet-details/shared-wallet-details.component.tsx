import { useMemo } from 'react';
import useSWR from 'swr';
import { Button, carterColors, CarterTabs, StatusChip, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import WalletService from '@/services/wallet/wallet.service';
import { DATE_FORMAT } from '@/common/constants';
import { LabelToolTip } from '@/components/tooltip';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import FieldItem from '@/components/field-item/field-item.component';
import useDateParser from '@/common/hooks/data-parser.hook';
import PageHeader from '@/components/page-header/page-header.component';
import { CloseIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import styles from './shared-wallet-details.module.scss';
import SharedWalletLinkedAds from './tabs/shared-wallet-linked-ads.component';
import SharedWalletTransactionLogs from './tabs/shared-wallet-transaction-log.component';

interface ISharedWalletDetails {
  onClose: () => void;
  sharedWalletId: string;
  showParentWalletRedirection: boolean;
}

const SharedWalletDetails: React.FC<ISharedWalletDetails> = props => {
  const { onClose, sharedWalletId, showParentWalletRedirection } = props;
  const { getParsedDate } = useDateParser();
  const router = useRouter();

  const walletService = useMemo(() => new WalletService(), []);

  const { data } = useSWR({ key: 'shared-wallet-details', sharedWalletId }, payload =>
    payload.sharedWalletId
      ? walletService.getSharedWalletById({ id: payload.sharedWalletId }, { silent: true })
      : undefined,
  );

  const walletData = data?.sharedWalletById;

  return (
    <div className={styles.container}>
      <PageHeader
        title={<LabelToolTip label={walletData?.name ?? ''} />}
        ActionComponent={() => <Button variant="text-only" icon={<CloseIcon />} size="small" onClick={onClose} />}
      />
      <div className={styles.info_container}>
        <div className={styles.left_section}>
          <FieldItem label="Shared Wallet Id" value={walletData?.id as string} />
          <FieldItem label="Status" value={<StatusChip label={walletData?.status ?? ''} />} />
          <FieldItem label="Created By" value={walletData?.ownerName} />
          <FieldItem label="Created On" value={getParsedDate(walletData?.createdAt, DATE_FORMAT.MMM_DD_YYYY_HH_MM)} />
          <FieldItem label="Last Used" value={getParsedDate(walletData?.updatedAt, DATE_FORMAT.MMM_DD_YYYY_HH_MM)} />
        </div>
        <div className={styles.right_section}>
          <FieldItem
            label="Available Balance"
            value={
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                <NumericHelper value={walletData?.availableBudget} config={{ trimTo: 5 }} fallback="$0" />
              </Typography>
            }
          />
          <FieldItem
            label="Total Ad Spend / Total Fund"
            value={
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                <NumericHelper value={walletData?.adSpent} fallback="$0" config={{ trimTo: 5 }} />
                {`/ `}
                <NumericHelper value={walletData?.totalBudget} fallback="$0" />
              </Typography>
            }
          />
        </div>
      </div>
      <div className={styles.body_container}>
        <CarterTabs
          variant="pill"
          tabs={[
            {
              title: 'Linked Ad Item',
              component: SharedWalletLinkedAds,
              additionalData: {
                data: walletData?.adItemsMapping ?? [],
              },
            },
            {
              title: 'Transaction Logs',
              component: SharedWalletTransactionLogs,
              additionalData: {
                sharedWalletId,
              },
            },
          ]}
          ActionComponent={() =>
            showParentWalletRedirection ? (
              <Button
                variant="text-only"
                size="small"
                className={styles.parent_wallet_btn}
                onClick={() => router.push(`${ROUTES.WALLET.BASE}/${walletData?.walletId}`)}
                label="View Parent Wallet"
              />
            ) : undefined
          }
        />
      </div>
    </div>
  );
};

export default SharedWalletDetails;
