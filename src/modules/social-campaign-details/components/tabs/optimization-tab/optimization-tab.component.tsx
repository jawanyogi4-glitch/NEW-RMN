import React, { useMemo, useState } from 'react';
import { ButtonGroup, Typography, carterColors } from 'shyftlabs-dsl';
import { ChannelCode, UnifiedCampaign } from 'types';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import styles from '../../../styles/optimization-tab.module.scss';
import NeedsAttentionTabComponent from './tabs/needs-attention-tab.component';
import ChangesTab from './tabs/changes-tab/changes-tab.component';
import RecommendationTab from './tabs/recommendations-tab/recommendations-tab.component';

interface IOptimizationTabConfiguration {
  campaign?: UnifiedCampaign;
  filteringDSPChannelCode?: ChannelCode;
  campaignStartDate?: string;
  campaignEndDate?: string;
}

const OptimizationTabComponent: React.FC<IOptimizationTabConfiguration> = ({
  campaign,
  filteringDSPChannelCode,
  campaignStartDate,
  campaignEndDate,
}) => {
  const { timeZone } = useAccount();
  const dateService = useMemo(() => new DateService(), []);
  const last30Days = dateService.getDateRange('last_30_days', timeZone);
  const filterStartDate = campaignStartDate
    ? DateTimeParser(campaignStartDate).format(DATE_FORMAT.DEFAULT)
    : last30Days.startDate?.format(DATE_FORMAT.DEFAULT);
  const filterEndDate = campaignEndDate
    ? DateTimeParser(campaignEndDate).format(DATE_FORMAT.DEFAULT)
    : last30Days.endDate?.format(DATE_FORMAT.DEFAULT);

  const [currentTab, setCurrentTab] = useState<string>('Needs Attention');

  const tabs = [
    {
      label: 'Needs Attention',
      component: NeedsAttentionTabComponent,
    },
    {
      label: 'Recommendation',
      component: RecommendationTab,
    },
    {
      label: 'Changes',
      component: ChangesTab,
    },
  ];
  const ActiveComponent = tabs.find(tab => tab.label === currentTab)?.component || tabs[0].component;

  return (
    <div className={styles.optimization_container}>
      <div className={styles.heading_container}>
        <Typography variant="subtitle-semibold" color={carterColors['text-900']}>
          Optimisations
        </Typography>
        <div className={styles.tab_container}>
          <ButtonGroup
            initialActive={currentTab}
            buttons={tabs}
            onClick={(label: string) => {
              setCurrentTab(label);
            }}
          />
        </div>
      </div>
      <ActiveComponent
        campaign={campaign}
        filteringDSPChannelCode={filteringDSPChannelCode}
        campaignStartDate={filterStartDate}
        campaignEndDate={filterEndDate}
      />
    </div>
  );
};

export default OptimizationTabComponent;
