import { useState } from 'react';
import { CarterTabs } from 'shyftlabs-dsl';
import { CampaignType, ReportScheduleFreq } from 'types';
import { CloseIcon } from '@/lib/icons';
import PageHeader from '@/components/page-header/page-header.component';
import styles from '../../styles/drawers/report-schedule-drawer.module.scss';
import ScheduleReportTab from '../schedule-report-tab.component';

interface TScheduleDrawerProps {
  handleClose: () => void;
  campaignType?: CampaignType;
}

const ReportScheduleDrawer: React.FC<TScheduleDrawerProps> = props => {
  const { handleClose, campaignType = CampaignType.Standard } = props;

  const [activeTab, setActiveTab] = useState<string>();

  const tabs = [
    {
      title: 'Daily',
      component: ScheduleReportTab,
      additionalData: { scheduleFrequency: ReportScheduleFreq.Daily, campaignType, activeTab },
    },
    {
      title: 'Weekly',
      component: ScheduleReportTab,
      additionalData: { scheduleFrequency: ReportScheduleFreq.Weekly, campaignType, activeTab },
    },
    {
      title: 'Monthly',
      component: ScheduleReportTab,
      additionalData: { scheduleFrequency: ReportScheduleFreq.Monthly, campaignType, activeTab },
    },
  ];

  return (
    <div className={styles.container}>
      <PageHeader title="Report Schedule" ActionComponent={() => <CloseIcon onClick={handleClose} />} />
      <div className={styles.body_container}>
        <CarterTabs noPadding tabs={tabs} variant="pill" activeTab={activeTab} onChange={setActiveTab} />
      </div>
    </div>
  );
};

export default ReportScheduleDrawer;
