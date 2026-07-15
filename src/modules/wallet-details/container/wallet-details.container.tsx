import { useRouter } from 'next/router';
import useSWR from 'swr';
import { useMemo, useState } from 'react';
import { Drawer } from '@mui/material';
import { StatusType, WalletKind } from 'types';
import { Button as CarterButton, CarterTabType, Chip, CarterTabs as Tabs, Typography } from 'shyftlabs-dsl';
import PageHeader from '@/components/page-header/page-header.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import WalletService from '@/services/wallet/wallet.service';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useUser from '@/contexts/user-data/user-data.hook';
import logger from '@/common/logger';
import { ADVERTISER_STATUS } from '@/common/constants';
import { NextPageWithLayout } from '@/types/common';
import ROUTES from '@/common/routes';
import { WalletDetailsTabs } from '@/modules/wallet/common/wallet.common';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import styles from '../styles/wallet-details.module.scss';
import WalletOverview from '../components/wallet-overview.component';
import WalletTransaction from '../components/Tabs/transaction.component';
import WalletAddItems from '../components/Tabs/ad-item.component';
import LinkedTeamWallet from '../components/Tabs/linked-team.component';
import ManageFund from '../components/wallet-drawers/manage-fund/manage-fund.component';
import SharedWalletTab from '../components/Tabs/shared-wallet.component';
import WalletLedger from '../components/Tabs/wallet-ledger/wallet-ledger.component';
import UnifiedCampaignForWalletComponent from '../components/Tabs/unified-campaign-for-wallet/unified-campaign-for-wallet.component';

const WalletDetails: NextPageWithLayout = () => {
  const { query, replace, push } = useRouter();
  const router = useRouter();
  const { enableSharedWallet, enableLedger } = useFeatureFlag();
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const walletService = useMemo(() => new WalletService(), []);
  const walletId = query.id as string;
  const { permission } = useUser();
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);

  const { showAlert } = useAlert();
  const { data: walletInfo, mutate: getUpdatedWalletMutate } = useSWR(
    {
      key: 'getWalletById',
      walletId,
    },
    payload => (payload.walletId ? walletService.getWalletById(walletId) : undefined),
  );

  const tabs = useMemo(() => {
    const isOnsiteWallet = walletInfo?.walletById?.kind === WalletKind.Onsite;
    const isOffsiteWallet = walletInfo?.walletById?.kind === WalletKind.Offsite;
    let tabsList: Array<CarterTabType> = [
      {
        title: WalletDetailsTabs.TRANSACTIONS,
        component: WalletTransaction,
        additionalData: {
          walletInfo: walletInfo?.walletById,
        },
      },
    ];
    if (isOnsiteWallet) {
      tabsList.push({
        title: WalletDetailsTabs.AD_ITEMS,
        component: WalletAddItems,
      });
    }
    if (isOffsiteWallet) {
      tabsList.push({
        title: WalletDetailsTabs.UNIFIED_CAMPAIGN,
        component: UnifiedCampaignForWalletComponent,
        additionalData: {
          wallet: walletInfo?.walletById,
        },
      });
    }
    if (enableLedger && isOnsiteWallet) {
      tabsList.push({
        title: WalletDetailsTabs.LEDGER,
        component: WalletLedger,
        additionalData: {
          walletInfo: walletInfo?.walletById,
        },
      });
    }
    tabsList.push({
      title: WalletDetailsTabs.LINKED,
      component: LinkedTeamWallet,
    });
    if (enableSharedWallet && isOnsiteWallet) {
      tabsList.push({
        title: WalletDetailsTabs.SHARED_WALLET,
        component: SharedWalletTab,
        additionalData: {
          walletInfo: walletInfo?.walletById,
        },
      });
    }
    return tabsList;
  }, [enableSharedWallet, enableLedger, walletInfo]);

  const handleArchive = async () => {
    const payload = {
      id: walletInfo?.walletById?.id || walletId,
      status: StatusType.Inactive,
    };
    try {
      await walletService
        .updateWalletStatus(payload)
        .then(_resp => {
          showAlert('Wallet Archived Successfully', AlertVariant.SUCCESS);
          push({
            pathname: ROUTES.WALLET.BASE,
            query: {
              tab: encodeURIComponent('archived wallets'),
            },
          });
        })
        .catch(err => {
          logger.error(err);
        });
    } catch (error) {
      showAlert((error as any).message, AlertVariant.ERROR);
    }
  };

  const walletEventHandler = async (type: string) => {
    if (type === 'edit') {
      replace({
        pathname: ROUTES.WALLET.ADD_WALLET,
        query: { edit: true, id: walletInfo?.walletById?.id },
      });
    }
    if (type === 'manage') {
      setIsDrawerVisible(true);
    }
    if (type === 'archive') {
      handleArchive();
    }
  };

  const isEditAllowed = walletInfo?.walletById?.isEditAllowed;

  return (
    <div className={styles.container}>
      <PageHeader
        title={
          <div className={styles.page_title}>
            <Chip disabled label={walletInfo?.walletById?.id || ''} />
            <Typography variant="body-large-semibold" trimLength={30}>
              {walletInfo?.walletById?.name || 'Wallet Details'}
            </Typography>
          </div>
        }
        showBackButton
        breadcrumbs={[
          { label: 'Wallet', url: ROUTES.WALLET.BASE },
          {
            label: walletInfo?.walletById?.name ?? 'Wallet Details',
          },
        ]}
        backUrl={router?.query?.backUrl ? ROUTES.WALLET.BASE : ''}
        ActionComponent={() => {
          if (!isEditAllowed) {
            return null;
          }
          return (permission?.WALLET.fullAccess || permission?.WALLET.manageWallet) &&
            walletInfo?.walletById?.status === ADVERTISER_STATUS.active ? (
            <div className={styles.headerActionWrapper}>
              <CarterButton
                disabled={
                  walletInfo?.walletById?.currentBalance > 0 ||
                  Number(walletInfo?.walletById.totalAmount) > 0 ||
                  (Number(walletInfo.walletById?.adSpent) > 0 &&
                    Number(walletInfo.walletById?.adSpent) >= Number(walletInfo.walletById.totalAmount))
                }
                onClick={() => walletEventHandler('archive')}
                label="Archive Wallet"
                variant="tertiary"
                className={styles.danger_archive}
                size="small"
              />
              <CarterButton
                onClick={() => walletEventHandler('manage')}
                label="Manage Fund"
                variant="tertiary"
                size="small"
              />
              <CarterButton
                onClick={() => walletEventHandler('edit')}
                label="Edit Wallet"
                variant="primary"
                size="small"
              />
            </div>
          ) : null;
        }}
      />
      <div className={styles.body_container}>
        <WalletOverview overview={walletInfo} />
        <Tabs variant="pill" tabs={tabs} activeTab={currentTab} onChange={handleTabChange} noPadding />
      </div>

      <Drawer open={isDrawerVisible} onClose={() => setIsDrawerVisible(false)} anchor="right">
        <ManageFund
          onCloseClick={() => setIsDrawerVisible(false)}
          activeWallet={walletInfo?.walletById as any}
          getAllWallets={getUpdatedWalletMutate}
        />
      </Drawer>
    </div>
  );
};

WalletDetails.getLayout = page => {
  return <InternalLayout head={{ title: 'Wallet Details' }}>{page}</InternalLayout>;
};

export default WalletDetails;
