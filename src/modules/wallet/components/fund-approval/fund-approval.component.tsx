import { useState } from 'react';
import { WalletKind } from 'types';
import { CarterTabs as Tabs, CarterTabType } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import PageHeader from '@/components/page-header/page-header.component';
import styles from '../../styles/fund-approval/fund-approval.module.scss';
import FundRequest from './fund-request.component';

interface IFundApproval {
  kinds: Array<WalletKind>;
  handleDrawerClose: () => void;
  handleRequestUpdate?: () => void;
}

const FundApproval: React.FC<IFundApproval> = props => {
  const { kinds, handleDrawerClose, handleRequestUpdate } = props;

  const tabs: CarterTabType[] = [
    {
      title: 'Requests',
      component: FundRequest,
      additionalData: {
        handleRequestUpdate,
        kinds,
        isArchived: false,
      },
    },
    {
      title: 'Archived Requests',
      component: FundRequest,
      additionalData: {
        kinds,
        isArchived: true,
      },
    },
  ];

  const [selectedTabIndex, setSelectedTabIndex] = useState<string>('requests');

  return (
    <div className={styles.container} data-testid="fund-approval-drawer">
      <PageHeader
        title="Fund Approval"
        ActionComponent={() => <CloseIcon data-testid="close-button" onClick={handleDrawerClose} />}
      />
      <div className={styles.body_container}>
        <Tabs noPadding tabs={tabs} variant="pill" activeTab={selectedTabIndex} onChange={setSelectedTabIndex} />
      </div>
    </div>
  );
};

export default FundApproval;
