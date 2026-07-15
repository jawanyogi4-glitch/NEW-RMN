import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import { Button as CarterButton, CarterTabType, CarterTabs as Tabs } from 'shyftlabs-dsl';

import ROUTES from '@/common/routes';
import { PlusIcon } from '@/lib/icons';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import useUser from '@/contexts/user-data/user-data.hook';
import PageHeader from '@/components/page-header/page-header.component';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import styles from '../styles/wallet.module.scss';
import WalletComponent from '../components/wallet.component';
import Team from '../../team/components/team.component';
import Archive from '../../archieve-wallet/components/archive-wallet.component';
import WalletSummary from '../components/wallet-summary.component';
import { WalletLayout } from '../helpers/wallet-styled.component';
import { getAddWalletRoute, WalletTabs, WalletTabTitle } from '../common/wallet.common';
import WalletInvoices from '../components/wallet-invoices/wallet-invoices.component';
import OffsiteWalletList from '../components/offsite-wallet-list.component';

const Wallet = () => {
  const router = useRouter();
  const { permission, isPublisher } = useUser();
  const { platformScope } = useAccountFeatures();
  const { enableOffsiteWallet, enableWalletInvoices } = useFeatureFlag();
  const canViewWalletInvoices = Boolean(permission?.WALLET.fullAccess || permission?.WALLET.manageWallet);

  const walletTabs = useMemo(() => {
    const walletTabs: Array<CarterTabType> = [];
    if (platformScope.onsite) {
      walletTabs.push({
        title: WalletTabs.ONSITE_WALLET,
        component: WalletComponent,
      });
    }
    if (platformScope.offsite && enableOffsiteWallet) {
      walletTabs.push({
        title: WalletTabs.OFFSITE_WALLET,
        component: OffsiteWalletList,
      });
    }
    walletTabs.push(
      {
        title: WalletTabs.TEAMS,
        component: Team,
      },
      {
        title: WalletTabs.ARCHIVED,
        component: Archive,
      },
    );

    if (canViewWalletInvoices && enableWalletInvoices) {
      walletTabs.push({
        title: WalletTabs.INVOICES,
        component: WalletInvoices,
      });
    }
    return walletTabs;
  }, [canViewWalletInvoices, enableWalletInvoices, platformScope, enableOffsiteWallet]);

  const getCurrentTab = () => {
    const activeTab = router?.query?.tab as string;
    if (!activeTab) return WalletTabs.ONSITE_WALLET.toLowerCase();
    return activeTab.toString();
  };

  const pageInfo = WalletTabTitle(getCurrentTab());

  return (
    <div>
      <PageHeader
        title={pageInfo.title}
        ActionComponent={() => {
          if (permission?.WALLET.fullAccess || permission?.WALLET.manageWallet) {
            const { title, buttonLabel, route } = pageInfo;
            if (title === WalletTabs.ARCHIVED || title === WalletTabs.INVOICES) return null;
            return (
              <CarterButton
                variant="primary"
                label={buttonLabel}
                data-testid={`${route}-button`}
                icon={<PlusIcon />}
                iconPosition="left"
                size="small"
                onClick={() =>
                  router.push(
                    route === ROUTES.WALLET.ADD_WALLET ? getAddWalletRoute(getCurrentTab(), platformScope) : route,
                  )
                }
              />
            );
          }
          return null;
        }}
      />

      {isPublisher && permission?.WALLET.fullAccess && getCurrentTab() === WalletTabs.ONSITE_WALLET.toLowerCase() && (
        <WalletLayout>
          <WalletSummary />
        </WalletLayout>
      )}

      <div className={styles.container}>
        <Tabs
          variant="pill"
          tabs={walletTabs}
          activeTab={getCurrentTab()}
          onChange={(tabId: string) => {
            router.push(`?tab=${tabId}`);
          }}
          noPadding
        />
      </div>
    </div>
  );
};

Wallet.getLayout = (page: React.ReactNode) => {
  return <InternalLayout head={{ title: 'Wallets' }}>{page}</InternalLayout>;
};

export default Wallet;
