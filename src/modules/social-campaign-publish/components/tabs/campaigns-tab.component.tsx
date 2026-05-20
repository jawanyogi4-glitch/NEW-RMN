import { FC } from 'react';
import { CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import styles from '../../styles/campaigns-tab.module.scss';

interface CampaignsTabProps {
  tabs: CarterTabType[];
}

export const CampaignsTab: FC<CampaignsTabProps> = ({ tabs }) => {
  return (
    <div className={styles.container}>
      {tabs.length > 0 ? (
        <CarterTabs noPadding tabs={tabs} variant="pill" />
      ) : (
        <div className={styles.empty}>No channel breakdown available.</div>
      )}
    </div>
  );
};
