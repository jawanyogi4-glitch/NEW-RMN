import { CarterTabs, CarterTabType, Typography } from 'shyftlabs-dsl';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import { YieldHelper } from '../../yield-helpers/yield-helpers.helper';
import styles from './yield-report.module.scss';

const {
  tabs: { yieldGroup, yieldKeywordCategory, yieldPartner },
} = YieldHelper;

const yieldTabs: CarterTabType[] = [
  {
    title: yieldGroup.title,
    component: yieldGroup.component,
  },
  {
    title: yieldPartner.title,
    component: yieldPartner.component,
  },
  {
    title: yieldKeywordCategory.title,
    component: yieldKeywordCategory.component,
  },
];

export const YieldReportComponent = () => {
  const { currentTab, handleTabChange } = useTabChangeHelper();
  return (
    <div className={styles.container}>
      <Typography variant="h3-semibold">Yield Group Level Report</Typography>

      <CarterTabs tabs={yieldTabs} variant="pill" activeTab={currentTab} onChange={handleTabChange} />
    </div>
  );
};
