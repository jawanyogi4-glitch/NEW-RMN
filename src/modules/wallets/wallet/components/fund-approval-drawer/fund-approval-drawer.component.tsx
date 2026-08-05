import { WalletKind } from 'types';
import { useMemo } from 'react';
import { defineTabs, Tabs } from 'carter-dsl';
import FundRequestList from './fund-request-list/fund-request-list.component';
import styles from './fund-approval-drawer.module.scss';

interface IFundApprovalDrawer {
  handleRequestUpdate: () => void;
  kinds: Array<WalletKind>;
}

const FundApprovalDrawer: React.FC<IFundApprovalDrawer> = props => {
  const { kinds, handleRequestUpdate } = props;
  const tabs = useMemo(() => {
    return defineTabs([
      {
        label: 'Requests',
        value: 'requests',
        content: FundRequestList,
        contentProps: {
          handleRequestUpdate,
          kinds,
          isArchived: false,
        },
      },
      {
        label: 'Archived Requests',
        value: 'archived-requests',
        content: FundRequestList,
        contentProps: {
          handleRequestUpdate,
          kinds,
          isArchived: true,
        },
      },
    ]);
  }, []);
  return (
    <div className={styles.container}>
      <Tabs tabs={tabs} />
    </div>
  );
};

export default FundApprovalDrawer;
