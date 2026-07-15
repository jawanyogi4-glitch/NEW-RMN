import { CarterTabType } from 'shyftlabs-dsl';
import { IWarningBar } from '@/components/warning-bar/warning-bar.component';
import DetailsPageOverview, { IBudgetItem } from './details-page-overview.component';
import DetailsPageTabs from './details-page-tabs.component';
import styles from './styles/details-page-layout.module.scss';

interface IDetailsLayout {
  isLoadingDetails?: boolean;
  budget: Partial<Record<'adSpent' | 'totalBudget', number>>;
  fieldsData: Array<{ key: string; label: string; value: React.ReactNode }>;
  tabs: Array<CarterTabType>;
  currentTab: string;
  handleTabChange: (tab: string) => void;
  budgetTitle?: string;
  warnings?: Array<IWarningBar>;
  onCloseWarning?: (index: number) => void;
  channelBudgets?: IBudgetItem[];
  campaignAdItemStartDate?: string;
}

const DetailsPageLayout = (props: IDetailsLayout) => {
  const {
    isLoadingDetails,
    budget,
    channelBudgets,
    fieldsData,
    tabs,
    currentTab,
    handleTabChange,
    budgetTitle = 'Campaign Budget',
    warnings,
    onCloseWarning,
    campaignAdItemStartDate,
  } = props;

  return (
    <div className={styles.content_wrapper}>
      <DetailsPageOverview
        isLoadingDetails={isLoadingDetails}
        budget={budget}
        budgetTitle={budgetTitle}
        fieldsData={fieldsData}
        warnings={warnings}
        onCloseWarning={onCloseWarning}
        channelBudgets={channelBudgets}
        campaignAdItemStartDate={campaignAdItemStartDate}
      />
      <DetailsPageTabs tabs={tabs} currentTab={currentTab} handleTabChange={handleTabChange} />
    </div>
  );
};

export default DetailsPageLayout;
