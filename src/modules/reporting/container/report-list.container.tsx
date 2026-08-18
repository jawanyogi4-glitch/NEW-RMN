import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import { Button, defineTabs, PageHeader, Tabs } from 'carter-dsl';
import { CampaignType } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import { PlusIcon } from '@/lib/icons';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import ROUTES from '@/common/routes';
import { NextPageWithLayout } from '@/types/common';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import styles from '../styles/report-list.module.scss';
import ReportsTab from '../components/tabs/reports-tab.component';
import { REPORTING_PAGE_DESCRIPTION, ReportingTabs } from '../common/reporting.common';

const ReportList: NextPageWithLayout = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { platformScope } = useAccountFeatures();
  const { enableSocialCampaign } = useFeatureFlag();

  // Feature flag condition similar to sidebar
  const hasSocialCampaignAccess = enableSocialCampaign && !permission?.OFFSITE_CAMPAIGNS.noAccess;

  const hasReportEditAccess =
    permission?.REPORT_GENERATION.fullAccess ||
    permission?.REPORT_GENERATION.campaignLevel ||
    permission?.REPORT_GENERATION.comprehensiveAccess;

  const tabs = useMemo(
    () =>
      defineTabs([
        {
          label: ReportingTabs.ONSITE,
          value: ReportingTabs.ONSITE,
          visible: platformScope.onsite,
          content: ReportsTab,
          contentProps: { campaignType: CampaignType.Standard },
        },
        {
          label: ReportingTabs.UNIFIED,
          value: ReportingTabs.UNIFIED,
          visible: platformScope.offsite && hasSocialCampaignAccess,
          content: ReportsTab,
          contentProps: { campaignType: CampaignType.Offsite },
        },
      ]),
    [platformScope.onsite, platformScope.offsite, hasSocialCampaignAccess],
  );

  const defaultTab = platformScope.onsite ? ReportingTabs.ONSITE : ReportingTabs.UNIFIED;
  const { currentTab, handleTabChange } = useTabChangeHelper({ defaultTab });

  return (
    <div className={styles.container}>
      <PageHeader
        title="Reporting"
        sticky
        description={REPORTING_PAGE_DESCRIPTION}
        data-testid="reporting-section"
        actions={
          hasReportEditAccess ? (
            <Button
              variant="primary"
              size="small"
              startIcon={<PlusIcon />}
              onClick={() => router.push(ROUTES.REPORT.ADD)}
              data-testid="reporting-new-report-button"
            >
              New Report
            </Button>
          ) : null
        }
      />

      <Tabs tabs={tabs} defaultTab={defaultTab} activeTab={currentTab} onTabChange={handleTabChange} />
    </div>
  );
};

ReportList.getLayout = page => {
  return <InternalLayout head={{ title: 'Reporting' }}>{page}</InternalLayout>;
};

export default ReportList;
