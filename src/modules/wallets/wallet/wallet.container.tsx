import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import { PageHeader, Button, defineTabs, Tabs } from 'carter-dsl';
import ROUTES from '@/common/routes';
import { PlusIcon } from '@/lib/icons';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import useUser from '@/contexts/user-data/user-data.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import { getAddWalletRoute, WalletTabs, WalletTabTitle } from '../common/wallet.common';
import OnsiteWalletList from './tabs/onsite-wallet-list/onsite-wallet-list.component';
import OffsiteWalletList from './tabs/offsite-wallet-list/offsite-wallet-list.component';
import TeamsList from './tabs/teams-list/teams-list.component';
import ArchivedWalletList from './tabs/archived-wallet-list/archived-wallet-list.component';
import WalletSummary from './components/wallet-summary/wallet-summary.component';
import styles from './wallet.module.scss';

const Wallet: NextPageWithLayout = () => {
  const router = useRouter();
  const { permission, isPublisher } = useUser();
  const { platformScope } = useAccountFeatures();
  const { enableOffsiteWallet } = useFeatureFlag();
  const { currentTab, handleTabChange } = useTabChangeHelper({
    defaultTab: platformScope.onsite ? WalletTabs.ONSITE_WALLET : WalletTabs.OFFSITE_WALLET,
  });

  const walletTabs = useMemo(() => {
    const tabs = defineTabs([
      {
        label: WalletTabs.ONSITE_WALLET,
        value: WalletTabs.ONSITE_WALLET,
        content: OnsiteWalletList,
        visible: platformScope.onsite,
      },
      {
        label: WalletTabs.OFFSITE_WALLET,
        value: WalletTabs.OFFSITE_WALLET,
        content: OffsiteWalletList,
        visible: platformScope.offsite && enableOffsiteWallet,
      },
      {
        label: WalletTabs.TEAMS,
        value: WalletTabs.TEAMS,
        content: TeamsList,
        visible: platformScope.onsite,
      },
      {
        label: WalletTabs.ARCHIVED,
        value: WalletTabs.ARCHIVED,
        content: ArchivedWalletList,
      },
    ]);
    return tabs;
  }, [platformScope, enableOffsiteWallet]);

  const pageInfo = WalletTabTitle(currentTab);
  const { title, buttonLabel, route } = pageInfo;

  const hasWalletPermission = permission?.WALLET.fullAccess || permission?.WALLET.manageWallet;
  const showAction = hasWalletPermission && title !== WalletTabs.ARCHIVED && title !== WalletTabs.INVOICES;
  const canShowWalletSummary = Boolean(isPublisher && permission?.WALLET.fullAccess);
  const isWalletSummaryVisible = canShowWalletSummary && currentTab === WalletTabs.ONSITE_WALLET;

  return (
    <div className={styles.container}>
      <PageHeader
        breadcrumbs={[{ label: 'Wallets' }]}
        title={pageInfo.title}
        sticky
        description="Create, fund, and manage wallets to control budgets and track spending across your campaigns"
        actions={
          showAction ? (
            <Button
              variant="primary"
              size="small"
              data-testid={`${route}-button`}
              startIcon={<PlusIcon />}
              onClick={() =>
                router.push(route === ROUTES.WALLET.ADD_WALLET ? getAddWalletRoute(currentTab, platformScope) : route)
              }
            >
              {buttonLabel}
            </Button>
          ) : null
        }
      />

      {canShowWalletSummary && (
        <div
          className={`${styles.summary_collapse}${isWalletSummaryVisible ? ` ${styles.summary_expanded}` : ''}`}
          aria-hidden={!isWalletSummaryVisible}
        >
          <div className={styles.summary_collapse_inner}>
            <WalletSummary />
          </div>
        </div>
      )}

      <Tabs
        tabs={walletTabs}
        defaultTab={WalletTabs.ONSITE_WALLET}
        activeTab={currentTab}
        onTabChange={handleTabChange}
      />
    </div>
  );
};

Wallet.getLayout = page => {
  return <InternalLayout head={{ title: 'Wallets' }}>{page}</InternalLayout>;
};

export default Wallet;
