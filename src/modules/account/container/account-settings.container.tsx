import { useMemo } from 'react';
import { CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import PageHeader from '@/components/page-header/page-header.component';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import styles from '../styles/account-settings.module.scss';
import GlobalSettingForm from '../components/global-settings-form/global-setting-form.component';
import BrandingForm from '../components/branding-form/branding-form.component';
import PageTypeACLForm from '../components/page-type-acl-form/page-type-acl-form.component';
import OffsiteFeesForm from '../components/offsite-fees/offsite-fees-form.component';

const AccountSettings: NextPageWithLayout = () => {
  const { platformScope } = useAccountFeatures();
  const { enableOffsiteWallet } = useFeatureFlag();

  const tabs = useMemo(() => {
    const baseTabs: CarterTabType[] = [];
    if (platformScope.onsite) {
      baseTabs.push({
        title: 'Global Settings',
        component: GlobalSettingForm,
      });
    }
    baseTabs.push({
      title: 'Branding',
      component: BrandingForm,
    });
    if (platformScope.onsite) {
      baseTabs.push({
        title: 'Page Category',
        component: PageTypeACLForm,
      });
    }
    if (platformScope.offsite && enableOffsiteWallet) {
      baseTabs.push({
        title: 'Off-site Fees',
        component: OffsiteFeesForm,
      });
    }
    return baseTabs;
  }, [platformScope, enableOffsiteWallet]);

  return (
    <div className={styles.container}>
      <PageHeader title="Account Settings" />
      <div className={styles.body_container}>
        <CarterTabs noPadding tabs={tabs} variant="pill" />
      </div>
    </div>
  );
};

AccountSettings.getLayout = page => {
  return <InternalLayout head={{ title: 'Account Settings' }}>{page}</InternalLayout>;
};

export default AccountSettings;
