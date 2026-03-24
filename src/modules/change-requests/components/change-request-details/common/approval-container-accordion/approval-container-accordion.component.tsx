import { carterColors, Tooltip, Typography } from 'shyftlabs-dsl';
import { StatusType } from 'types';
import { ChevronsDown } from '@/lib/icons';
import styles from './approval-container-accordion.module.scss';

type TApprovalContainerAccordion = {
  title: string;
  isExpanded: boolean;
  onExpandClick: () => void;
  actionable?: boolean;
  onActionClick?: (status: StatusType) => void;
  approvedAll?: boolean;
  rejectedAll?: boolean;
};

const ApprovalContainerAccordion: React.FC<TApprovalContainerAccordion> = props => {
  const { title, isExpanded, onExpandClick, actionable, onActionClick, approvedAll, rejectedAll } = props;
  return (
    <div className={styles.container}>
      <div className={styles.left_container}>
        <Tooltip title={isExpanded ? 'Collapse All' : 'Expand All'}>
          <button onClick={onExpandClick} className={styles.expand_icon} data-expanded={isExpanded}>
            <ChevronsDown />
          </button>
        </Tooltip>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          {title}
        </Typography>
      </div>
      {actionable && (
        <div className={styles.action_container}>
          <button
            className={styles.approve_button}
            data-selected={approvedAll}
            onClick={() => {
              if (onActionClick) {
                onActionClick(StatusType.Active);
              }
            }}
            data-testid={title.includes('Total Ad Item') ? 'aditem-approve-all-button' : 'creative-approve-all-button'}
          >
            <Typography variant="body-semibold">Approve All</Typography>
          </button>
          <button
            className={styles.reject_button}
            data-selected={rejectedAll}
            onClick={() => {
              if (onActionClick) {
                onActionClick(StatusType.Denied);
              }
            }}
          >
            <Typography variant="body-semibold">Reject All</Typography>
          </button>
        </div>
      )}
    </div>
  );
};

export default ApprovalContainerAccordion;
