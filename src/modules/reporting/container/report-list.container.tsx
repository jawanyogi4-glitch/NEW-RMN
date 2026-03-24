import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import { Button, CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import { CampaignType } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import { PlusIcon } from '@/lib/icons';
import PageHeader from '@/components/page-header/page-header.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import ROUTES from '@/common/routes';
import { NextPageWithLayout } from '@/types/common';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import styles from '../styles/report-list.module.scss';
import ReportsTab from '../components/tabs/reports-tab.component';

const ReportList: NextPageWithLayout = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { platformScope } = useAccountFeatures();
  const { enableSocialCampaign } = useFeatureFlag();
  const { currentTab, handleTabChange } = useTabChangeHelper();

  // Feature flag condition similar to sidebar
  const hasSocialCampaignAccess = enableSocialCampaign && !permission?.OFFSITE_CAMPAIGNS.noAccess;

  const hasReportEditAccess =
    permission?.REPORT_GENERATION.fullAccess ||
    permission?.REPORT_GENERATION.campaignLevel ||
    permission?.REPORT_GENERATION.comprehensiveAccess;

  const tabs: CarterTabType[] = useMemo(() => {
    const baseTabs: Array<CarterTabType> = [];
    if (platformScope.onsite) {
      baseTabs.push({
        title: 'Onsite-Report',
        component: ReportsTab,
        additionalData: { campaignType: CampaignType.Standard },
      });
    }
    if (platformScope.offsite && hasSocialCampaignAccess) {
      baseTabs.push({
        title: 'Offsite-Report',
        component: ReportsTab,
        additionalData: { campaignType: CampaignType.Offsite },
      });
    }
    return baseTabs;
  }, [platformScope, hasSocialCampaignAccess]);

  return (
    <div className={styles.container}>
      <PageHeader
        title="Reporting"
        testId="reporting-section"
        ActionComponent={() =>
          hasReportEditAccess ? (
            <Button
              label="New Report"
              icon={<PlusIcon />}
              iconPosition="left"
              size="small"
              variant="primary"
              onClick={() => router.push(ROUTES.REPORT.ADD)}
              data-testid="reporting-new-report-button"
            />
          ) : null
        }
      />
      <div className={styles.body_container}>
        <div className={styles.tabs_container}>
          <CarterTabs activeTab={currentTab} onChange={handleTabChange} tabs={tabs} variant="pill" noPadding />
        </div>
      </div>
    </div>
  );
};

ReportList.getLayout = page => {
  return <InternalLayout head={{ title: 'Reporting' }}>{page}</InternalLayout>;
};

export default ReportList;
