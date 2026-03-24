import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import { CarterTabs, CarterTabType, Button } from 'shyftlabs-dsl';
import PageHeader from '@/components/page-header/page-header.component';
import { PlusIcon } from '@/lib/icons';
import useUser from '@/contexts/user-data/user-data.hook';
import ROUTES from '@/common/routes';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { PlatformScope } from '@/common/constants';
import CohortListingComponent from '../components/cohort/cohort-listing.component';
import KeyValuesComponent from '../components/key-values/key-values.component';
import styles from '../styles/audiences.module.scss';
import { AudienceTabs, AudienceTabTitle } from '../helper/audiences.helper';
import OffsiteCohortListingComponent from '../components/cohort/offsite-cohort-listing-component';

const ActionButton: React.FC = () => {
  const { permission } = useUser();
  const { push } = useRouter();
  const { currentTab } = useTabChangeHelper();
  const { enableOnsiteAudience } = useFeatureFlag();
  const { platformScope } = useAccountFeatures();
  const activeTab = useMemo(() => {
    if (platformScope.both && currentTab) {
      return currentTab === 'on-site cohorts' ? PlatformScope.OnSite : PlatformScope.OffSite;
    }
    if (platformScope.onsite) {
      return PlatformScope.OnSite;
    }
    if (platformScope.offsite) {
      return PlatformScope.OffSite;
    }
  }, [currentTab, platformScope]);

  const showCreateAudienceTab = platformScope.offsite || (platformScope.onsite && enableOnsiteAudience);

  const hasAudienceEditAccess = permission?.AUDIENCE_KEYS_VALUES.fullAccess;

  const handleCreateAudienceClick = () => {
    push({ pathname: ROUTES.AUDIENCE.AUDIENCE_ADD, query: { destination: activeTab } });
  };

  const handleCreateKeyValueClick = () => {
    push(ROUTES.AUDIENCE.KEY_VALUES_ADD);
  };

  if (!hasAudienceEditAccess) return null;

  return (
    <div style={{ display: 'flex', gap: '8px' }}>
      {showCreateAudienceTab && (
        <Button
          variant="primary"
          icon={<PlusIcon />}
          iconPosition="left"
          label="Create Audience"
          onClick={handleCreateAudienceClick}
          size="small"
        />
      )}
      {platformScope.onsite && (
        <Button
          variant="primary"
          icon={<PlusIcon />}
          iconPosition="left"
          label="New Key/Value"
          onClick={handleCreateKeyValueClick}
          size="small"
          data-testid="audience-new-keyvalue-button"
        />
      )}
    </div>
  );
};

const Audiences = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const { platformScope } = useAccountFeatures();
  const { enableSocialCampaign, enableOnsiteAudience } = useFeatureFlag();
  const hasSocialCampaignAccess = enableSocialCampaign && !permission?.OFFSITE_CAMPAIGNS.noAccess;

  const tabs = useMemo(() => {
    const baseTabs: CarterTabType[] = [];
    if (platformScope.onsite && enableOnsiteAudience) {
      baseTabs.push({
        title: 'On-site Cohorts',
        component: CohortListingComponent,
      });
    }
    if (platformScope.offsite && hasSocialCampaignAccess) {
      baseTabs.push({
        title: 'Off-site Cohorts',
        component: OffsiteCohortListingComponent,
      });
    }
    if (platformScope.onsite) {
      baseTabs.push({
        title: 'Key/Values',
        component: KeyValuesComponent,
        'data-testid': 'audience-keyvalues-tab',
      });
    }
    return baseTabs;
  }, [platformScope, enableOnsiteAudience]);

  const getCurrentTab = () => {
    const activeTab = router?.query?.tab as string;
    if (!activeTab) return AudienceTabs.AUDIENCES.toLowerCase();
    return activeTab.toString();
  };

  const pageInfo = AudienceTabTitle(getCurrentTab());

  return (
    <>
      <PageHeader title={pageInfo.title} ActionComponent={ActionButton} />
      <div className={styles.container}>
        <CarterTabs tabs={tabs} activeTab={currentTab} noPadding onChange={handleTabChange} variant="pill" />
      </div>
    </>
  );
};

export default Audiences;
