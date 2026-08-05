import { useRouter } from 'next/router';
import useSWR from 'swr';
import { useEffect, useMemo, useState } from 'react';
import { StatusType, WalletKind } from 'types';
import { Button, defineTabs, MoreMenu, PageHeader, Tabs } from 'carter-dsl';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import WalletService from '@/services/wallet/wallet.service';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useUser from '@/contexts/user-data/user-data.hook';
import logger from '@/common/logger';
import { NextPageWithLayout } from '@/types/common';
import { ArchiveIcon, Banknote, MoreVerticalIcon, PencilIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import { WalletDetailsTabs } from '@/modules/wallets/common/wallet.common';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { handleNavigateBack } from '@/common/routing-helper';
import styles from '../styles/wallet-details.module.scss';
import WalletOverview from '../components/wallet-overview.component';
import WalletOverviewSkeleton from '../components/wallet-overview-skeleton.component';
import WalletTransactions from '../components/tabs/wallet-transactions/wallet-transactions.component';
import WalletAdItem from '../components/tabs/wallet-ad-item/wallet-ad-item.component';
import WalletLinkedTeams from '../components/tabs/wallet-linked-teams/wallet-linked-teams.component';
import ManageFund from '../components/wallet-drawers/manage-fund/manage-fund.component';
import SharedWalletTab from '../components/tabs/shared-wallet-tab/shared-wallet-tab.component';
import WalletLedger from '../components/tabs/wallet-ledger/wallet-ledger.component';
import UnifiedCampaignForWalletComponent from '../components/tabs/unified-campaign-for-wallet/unified-campaign-for-wallet.component';
import BalanceAndLimit from '../components/tabs/balance-and-limit/balance-and-limit.component';

const WalletDetails: NextPageWithLayout = () => {
  const { query, replace, push } = useRouter();
  const router = useRouter();
  const { enableSharedWallet, enableLedger } = useFeatureFlag();
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const walletService = useMemo(() => new WalletService(), []);
  const walletId = query.id as string;
  const { permission } = useUser();
  const [isManageFundOpen, setIsManageFundOpen] = useState<boolean>(false);

  const { showAlert } = useAlert();

  useEffect(() => {
    if (!query.paymentError) return;
    showAlert(query.paymentError as string, AlertVariant.ERROR);
    replace({ pathname: router.pathname, query: { id: walletId } }, undefined, { shallow: true });
  }, []);
  const {
    isLoading,
    data: walletInfo,
    mutate: getUpdatedWalletMutate,
  } = useSWR(
    walletId
      ? {
          key: 'getWalletById',
          walletId,
        }
      : null,
    payload => walletService.getWalletById(payload.walletId, { silent: true }),
  );

  const wallet = walletInfo?.walletById;

  const tabs = useMemo(() => {
    const isOnsiteWallet = walletInfo?.walletById?.kind === WalletKind.Onsite;
    const isOffsiteWallet = walletInfo?.walletById?.kind === WalletKind.Offsite;
    const tabs = defineTabs([
      {
        label: WalletDetailsTabs.TRANSACTIONS,
        value: WalletDetailsTabs.TRANSACTIONS,
        content: WalletTransactions,
        contentProps: {
          walletInfo: walletInfo?.walletById,
        },
      },
      {
        label: WalletDetailsTabs.AD_ITEMS,
        value: WalletDetailsTabs.AD_ITEMS,
        content: WalletAdItem,
        visible: isOnsiteWallet,
      },
      {
        label: WalletDetailsTabs.UNIFIED_CAMPAIGN,
        value: WalletDetailsTabs.UNIFIED_CAMPAIGN,
        content: UnifiedCampaignForWalletComponent,
        contentProps: {
          wallet: walletInfo?.walletById,
        },
        visible: isOffsiteWallet,
      },
      {
        label: WalletDetailsTabs.LEDGER,
        value: WalletDetailsTabs.LEDGER,
        content: WalletLedger,
        contentProps: {
          walletInfo: walletInfo?.walletById,
        },
        visible: isOnsiteWallet && enableLedger,
      },
      {
        label: WalletDetailsTabs.LINKED,
        value: WalletDetailsTabs.LINKED,
        content: WalletLinkedTeams,
        visible: isOnsiteWallet,
      },
      {
        label: WalletDetailsTabs.SHARED_WALLET,
        value: WalletDetailsTabs.SHARED_WALLET,
        content: SharedWalletTab,
        contentProps: {
          walletInfo: walletInfo?.walletById,
        },
        visible: enableSharedWallet && isOnsiteWallet,
      },
      {
        label: WalletDetailsTabs.BALANCE_AND_LIMIT,
        value: WalletDetailsTabs.BALANCE_AND_LIMIT,
        content: BalanceAndLimit,
        contentProps: {
          walletId,
          wallet: walletInfo?.walletById,
        },
        visible: isOffsiteWallet,
      },
    ]);
    return tabs;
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
      setIsManageFundOpen(true);
    }
    if (type === 'archive') {
      handleArchive();
    }
  };

  const isEditAllowed = wallet?.isEditAllowed;

  const isActionAllowed =
    isEditAllowed &&
    (permission?.WALLET.fullAccess || permission?.WALLET.manageWallet) &&
    wallet?.status === StatusType.Active;

  const isWalletNonArchivable =
    wallet?.currentBalance > 0 ||
    Number(wallet?.totalAmount) > 0 ||
    (Number(wallet?.adSpent) > 0 && Number(wallet?.adSpent) >= Number(wallet?.totalAmount));

  return (
    <div className={styles.container}>
      <PageHeader
        loading={isLoading}
        title={walletInfo?.walletById?.name || 'Wallet Details'}
        sticky
        breadcrumbs={[
          { label: 'Wallets', href: ROUTES.WALLET.BASE },
          {
            label: walletInfo?.walletById?.name ?? '',
          },
        ]}
        badge={{
          size: 'medium',
          children: walletInfo?.walletById?.id || '',
        }}
        onBack={() => {
          if (router?.query?.backUrl) {
            router.replace(ROUTES.WALLET.BASE);
            return;
          }
          handleNavigateBack(router, ROUTES.WALLET.BASE);
        }}
        actions={
          isActionAllowed && (
            <div className={styles.actions_container}>
              <Button startIcon={<Banknote />} onClick={() => walletEventHandler('manage')} variant="secondary">
                Manage Funds
              </Button>
              <MoreMenu
                trigger={<Button startIcon={<MoreVerticalIcon />} variant="secondary" />}
                items={[
                  {
                    id: 'edit-wallet',
                    label: 'Edit Wallet',
                    icon: <PencilIcon />,
                    onClick: () => walletEventHandler('edit'),
                  },
                  {
                    id: 'archive-wallet',
                    label: 'Archive Wallet',
                    icon: <ArchiveIcon />,
                    onClick: () => walletEventHandler('archive'),
                    disabled: isWalletNonArchivable,
                  },
                ]}
              />
            </div>
          )
        }
      />
      {isLoading ? <WalletOverviewSkeleton /> : <WalletOverview overview={walletInfo} />}
      {!isLoading && (
        <Tabs tabs={tabs} activeTab={currentTab || WalletDetailsTabs.TRANSACTIONS} onTabChange={handleTabChange} />
      )}

      <ManageFund
        open={isManageFundOpen}
        onClose={() => setIsManageFundOpen(false)}
        activeWallet={walletInfo?.walletById as any}
        getAllWallets={getUpdatedWalletMutate}
      />
    </div>
  );
};

WalletDetails.getLayout = page => {
  return <InternalLayout head={{ title: 'Wallet Details' }}>{page}</InternalLayout>;
};

export default WalletDetails;
