import { FormikTouched } from 'formik';
import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Button, CarterTabType, CarterTabs as Tabs } from 'shyftlabs-dsl';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import PageHeader from '@/components/page-header/page-header.component';
import useUser from '@/contexts/user-data/user-data.hook';
import { NextPageWithLayout } from '@/types/common';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import styles from '../styles/account.module.scss';
import GlobalSetting from '../components/global-setting.component';
import Branding from '../components/branding.component';
import PageCategory from '../components/page-category.component';
import { AccountTabs, AccountTabTitle } from '../helper/global-settings.helper';

const Account: NextPageWithLayout = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { platformScope } = useAccountFeatures();
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const getCurrentTab = () => {
    if (!currentTab) return AccountTabs.GLOBAL.toLowerCase();
    return currentTab.toString();
  };

  const pageInfo = AccountTabTitle(getCurrentTab());
  const isViewOnly = useMemo(() => permission?.ACCOUNT_SETUP?.viewAccess, [permission]);

  const accountFormRef = useRef<HTMLFormElement>();
  const [isFormDirty, setIsFormDirty] = useState(false);

  const handleFormStatusChange = (_dirty: boolean, touched: FormikTouched<any>) => {
    const hasTouched = _dirty || Object.keys(touched).length > 0;
    setIsFormDirty(hasTouched);
  };

  const tabComponents = useMemo(
    () => ({
      globalSettings: {
        component: GlobalSetting,
        props: {
          isViewOnly,
          formRef: accountFormRef,
          onFormStatusChange: handleFormStatusChange,
        },
      },
      branding: {
        component: Branding,
        props: {
          isViewOnly,
          formRef: accountFormRef,
          onFormStatusChange: handleFormStatusChange,
        },
      },
      pageCategory: {
        component: PageCategory,
        props: {
          isViewOnly,
          formRef: accountFormRef,
          onFormStatusChange: handleFormStatusChange,
        },
      },
    }),
    [isViewOnly],
  );

  const tabs = useMemo(() => {
    const baseTabs: CarterTabType[] = [];
    if (platformScope.onsite) {
      baseTabs.push({
        title: 'Global Settings',
        component: tabComponents.globalSettings.component,
        additionalData: tabComponents.globalSettings.props,
      });
    }
    baseTabs.push({
      title: 'Branding',
      component: tabComponents.branding.component,
      additionalData: tabComponents.branding.props,
    });
    if (platformScope.onsite) {
      baseTabs.push({
        title: 'Page Category',
        component: tabComponents.pageCategory.component,
        additionalData: tabComponents.pageCategory.props,
      });
    }
    return baseTabs;
  }, [tabComponents, platformScope]);

  const handleDiscard = () => {
    accountFormRef?.current?.dispatchEvent(new Event('reset', { cancelable: true, bubbles: true }));
    router.back();
  };

  const renderActions = () => {
    if (isViewOnly) return null;
    return (
      <div className={styles.actions_container}>
        <Button label="Discard" type="button" variant="text-only" size="small" onClick={handleDiscard} />
        <Button
          label="Save Changes"
          size="small"
          variant="primary"
          type="button"
          disabled={!isFormDirty}
          onClick={() => {
            accountFormRef?.current?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
          }}
        />
      </div>
    );
  };

  return (
    <div>
      <PageHeader title={pageInfo.title} ActionComponent={renderActions} />
      <div className={styles.container}>
        <Tabs noPadding tabs={tabs} onChange={handleTabChange} variant="pill" activeTab={currentTab} />
      </div>
    </div>
  );
};

Account.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default Account;
