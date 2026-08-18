import { useMemo } from 'react';
import { defineTabs, Drawer, Tabs } from 'carter-dsl';
import { CampaignType, ReportScheduleFreq } from 'types';
import ScheduleReportTab from '../schedule-report-tab.component';

interface TScheduleDrawerProps {
  open: boolean;
  handleClose: () => void;
  campaignType?: CampaignType;
}

const ReportScheduleDrawer: React.FC<TScheduleDrawerProps> = props => {
  const { open, handleClose, campaignType = CampaignType.Standard } = props;

  // Only the active tab is mounted, so each frequency gets its own fresh filter state.
  const tabs = useMemo(
    () =>
      defineTabs([
        {
          label: 'Daily',
          value: ReportScheduleFreq.Daily,
          content: ScheduleReportTab,
          contentProps: { scheduleFrequency: ReportScheduleFreq.Daily, campaignType },
        },
        {
          label: 'Weekly',
          value: ReportScheduleFreq.Weekly,
          content: ScheduleReportTab,
          contentProps: { scheduleFrequency: ReportScheduleFreq.Weekly, campaignType },
        },
        {
          label: 'Monthly',
          value: ReportScheduleFreq.Monthly,
          content: ScheduleReportTab,
          contentProps: { scheduleFrequency: ReportScheduleFreq.Monthly, campaignType },
        },
      ]),
    [campaignType],
  );

  return (
    <Drawer
      open={open}
      drawerWidth="lg"
      onOpenChange={nextOpen => {
        if (!nextOpen) handleClose();
      }}
      header={{
        title: 'Report Schedule',
        description: 'Reports scheduled to be generated automatically',
        onClose: handleClose,
      }}
    >
      <Tabs tabs={tabs} defaultTab={ReportScheduleFreq.Daily} />
    </Drawer>
  );
};

export default ReportScheduleDrawer;
