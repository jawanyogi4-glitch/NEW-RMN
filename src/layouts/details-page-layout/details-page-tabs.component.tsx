import { CarterTabType, CarterTabs } from 'shyftlabs-dsl';
import styles from './styles/details-page-layout.module.scss';

interface DetailsPageTabsProps {
  tabs: Array<CarterTabType>;
  currentTab: string;
  handleTabChange: (tab: string) => void;
}

const DetailsPageTabs = ({ tabs, currentTab, handleTabChange }: DetailsPageTabsProps) => {
  return (
    <div className={styles.tab_section}>
      <CarterTabs tabs={tabs} noPadding variant="pill" onChange={handleTabChange} activeTab={currentTab} />
    </div>
  );
};

export default DetailsPageTabs;
