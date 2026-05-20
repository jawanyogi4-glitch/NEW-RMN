import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import { Button as CarterButton, CarterTabType, CarterTabs as Tabs } from 'shyftlabs-dsl';

import { PlusIcon } from '@/lib/icons';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import useUser from '@/contexts/user-data/user-data.hook';
import PageHeader from '@/components/page-header/page-header.component';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import styles from '../styles/wallet.module.scss';
import WalletComponent from '../components/wallet.component';
import Team from '../../team/components/team.component';
import Archive from '../../archieve-wallet/components/archive-wallet.component';
import WalletSummary from '../components/wallet-summary.component';
import { WalletLayout } from '../helpers/wallet-styled.component';
import { WalletTabs, WalletTabTitle } from '../common/wallet.common';
import WalletInvoices from '../components/wallet-invoices/wallet-invoices.component';

const allWalletTabs: CarterTabType[] = [
  {
    title: WalletTabs.WALLET,
    component: WalletComponent,
  },
  {
    title: WalletTabs.TEAMS,
    component: Team,
  },
  {
    title: WalletTabs.ARCHIVED,
    component: Archive,
  },
];

const Wallet = () => {
  const router = useRouter();
  const { permission, isPublisher } = useUser();
  const { enableWalletInvoices } = useFeatureFlag();
  const canViewWalletInvoices = Boolean(permission?.WALLET.fullAccess || permission?.WALLET.manageWallet);

  const walletTabs = useMemo(() => {
    if (canViewWalletInvoices && enableWalletInvoices) {
      return [
        ...allWalletTabs,
        {
          title: WalletTabs.INVOICES,
          component: WalletInvoices,
        },
      ];
    }
    return allWalletTabs;
  }, [canViewWalletInvoices, enableWalletInvoices]);

  const getCurrentTab = () => {
    const activeTab = router?.query?.tab as string;
    if (!activeTab) return WalletTabs.WALLET.toLowerCase();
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
                onClick={() => router.push(route)}
              />
            );
          }
          return null;
        }}
      />

      {isPublisher && permission?.WALLET.fullAccess && getCurrentTab() === WalletTabs.WALLET.toLowerCase() && (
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
  return <InternalLayout head={{ title: WalletTabs.WALLET }}>{page}</InternalLayout>;
};

export default Wallet;
