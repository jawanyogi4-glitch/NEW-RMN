import { carterColors, StatusChip, Tooltip, Typography } from 'shyftlabs-dsl';
import { PropsWithChildren } from 'react';
import { Maybe, StatusType } from 'types';
import { CheckIcon, ChevronDownIcon, CloseIcon } from '@/lib/icons';
import styles from './approval-accordion.module.scss';

type ApprovalAccordionType = {
  name: string;
  status?: Maybe<StatusType>;
  id: number;
  isExpanded?: boolean;
  actionable?: boolean;
  approved?: boolean;
  rejected?: boolean;
  handleExpandClick?: () => void;
  handleActionClick?: (status: StatusType) => void;
};

const ApprovalAccordion: React.FC<PropsWithChildren<ApprovalAccordionType>> = props => {
  const { name, children, status, isExpanded, handleExpandClick, actionable, handleActionClick, approved, rejected } =
    props;
  return (
    <div className={styles.container}>
      <div className={styles.header_container} onClick={handleExpandClick}>
        <div className={styles.info_container}>
          <div className={styles.expand_button} data-expanded={isExpanded}>
            <ChevronDownIcon />
          </div>
          <div
            className={styles.title_wrapper}
            onMouseDown={e => e.stopPropagation()}
            onClick={e => e.stopPropagation()}
          >
            <Typography variant="body-semibold" color={carterColors['text-800']}>
              {name}
            </Typography>
          </div>
        </div>
        {actionable ? (
          <div className={styles.action_container}>
            <Tooltip title="Approve">
              <button
                className={styles.approve_button}
                data-selected={approved}
                onClick={e => {
                  e.stopPropagation();
                  if (handleActionClick) {
                    handleActionClick(StatusType.Active);
                  }
                }}
              >
                <CheckIcon />
              </button>
            </Tooltip>
            <Tooltip title="Reject">
              <button
                className={styles.reject_button}
                data-selected={rejected}
                onClick={e => {
                  e.stopPropagation();
                  if (handleActionClick) {
                    handleActionClick(StatusType.Denied);
                  }
                }}
              >
                <CloseIcon />
              </button>
            </Tooltip>
          </div>
        ) : (
          <StatusChip label={status as string} />
        )}
      </div>
      {isExpanded && <div className={styles.body_container}>{children}</div>}
    </div>
  );
};

export default ApprovalAccordion;
