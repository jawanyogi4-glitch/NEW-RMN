import { FC } from 'react';
import { TabItem, Tabs } from 'carter-dsl';
import styles from '../../styles/campaigns-tab.module.scss';

interface CampaignsTabProps {
  tabs: TabItem[];
}

export const CampaignsTab: FC<CampaignsTabProps> = ({ tabs }) => {
  return (
    <div className={styles.container}>
      {tabs.length > 0 ? <Tabs tabs={tabs} /> : <div className={styles.empty}>No channel breakdown available.</div>}
    </div>
  );
};
