import { Button, defineTabs, PageHeader, Tabs } from 'carter-dsl';
import { useRouter } from 'next/router';
import { useMemo } from 'react';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import { PlusIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import { PlatformScope } from '@/common/constants';
import { getAudienceTabInfo } from '../helper/audiences.helper';
import KeyValuesComponent from './tabs/key-values/key-values-list.component';
import styles from './audiences.module.scss';
import OnsiteCohortList from './tabs/onsite-cohort-list/onsite-cohort-list.component';
import UnifiedCohortList from './tabs/unified-cohort-list/unified-cohort-list.component';

const Audiences: NextPageWithLayout = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { platformScope } = useAccountFeatures();
  const { enableOnsiteAudience } = useFeatureFlag();
  const hasSocialCampaignAccess = platformScope.offsite && !permission?.OFFSITE_CAMPAIGNS.noAccess;
  const isActionable = permission?.AUDIENCE_KEYS_VALUES.fullAccess;
  const showCreateAudienceTab = platformScope.offsite || (platformScope.onsite && enableOnsiteAudience);

  const initialTab = useMemo(() => {
    if (platformScope.onsite && enableOnsiteAudience) return 'onsite-cohorts';
    if (platformScope.offsite && hasSocialCampaignAccess) return 'unified-cohorts';
    return 'key-values';
  }, [platformScope, enableOnsiteAudience, hasSocialCampaignAccess]);

  const { currentTab, handleTabChange } = useTabChangeHelper({ defaultTab: initialTab });

  const tabs = useMemo(() => {
    return defineTabs([
      {
        label: 'On-site Cohorts',
        value: 'onsite-cohorts',
        content: OnsiteCohortList,
        visible: platformScope.onsite && enableOnsiteAudience,
      },
      {
        label: 'Unified Cohorts',
        value: 'unified-cohorts',
        content: UnifiedCohortList,
        visible: platformScope.offsite && hasSocialCampaignAccess,
      },
      {
        label: 'Key/Values',
        value: 'key-values',
        content: KeyValuesComponent,
        visible: platformScope.onsite,
        testId: 'audience-keyvalues-tab',
      },
    ]);
  }, [platformScope, enableOnsiteAudience, hasSocialCampaignAccess]);

  const tabInfo = getAudienceTabInfo(currentTab);

  const handleCreateAudienceClick = () => {
    if (!platformScope.both) {
      router.push(ROUTES.AUDIENCE.AUDIENCE_ADD);
      return;
    }

    const activeTab = currentTab || initialTab;
    const destination = activeTab === 'onsite-cohorts' ? PlatformScope.OnSite : PlatformScope.OffSite;
    router.push({ pathname: ROUTES.AUDIENCE.AUDIENCE_ADD, query: { destination } });
  };

  const handleCreateKeyValueClick = () => {
    router.push(ROUTES.AUDIENCE.KEY_VALUES_ADD);
  };

  return (
    <div className={styles.container}>
      <PageHeader
        title={tabInfo.title}
        description={tabInfo.description}
        sticky
        actions={
          isActionable && (
            <>
              {platformScope.onsite && (
                <Button variant="secondary" startIcon={<PlusIcon />} onClick={handleCreateKeyValueClick}>
                  Create Key/Value
                </Button>
              )}
              {showCreateAudienceTab && (
                <Button startIcon={<PlusIcon />} onClick={handleCreateAudienceClick}>
                  Create Audience
                </Button>
              )}
            </>
          )
        }
      />
      <Tabs tabs={tabs} defaultTab={initialTab} activeTab={currentTab} onTabChange={handleTabChange} />
    </div>
  );
};

Audiences.getLayout = page => <InternalLayout head={{ title: 'Audiences' }}>{page}</InternalLayout>;

export default Audiences;
