import { StatusType } from 'types';
import { useState } from 'react';
import { sortArrayV2 } from '@/common/helpers';
import { ChangeRequestItemMapping } from '@/modules/change-requests/provider/change-request-details.provider';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import ApprovalContainerAccordion from '../../../common/approval-container-accordion/approval-container-accordion.component';
import ApprovalAccordion from '../../../common/approval-accordion/approval-accordion.component';
import ApprovalCreativeDetails from '../../../creative/approval-creative-details.component';
import styles from './approval-ad-item-creatives.module.scss';

type ExpandAction = { type: 'all' } | { type: 'toggle'; id: number };

interface IApprovalAdItemCreatives extends ChangeRequestItemMapping {}

const ApprovalAdItemCreatives: React.FC<IApprovalAdItemCreatives> = props => {
  const { id: adItemId, name: adItemName, creativeMapping } = props;
  const [expandedCreatives, setExpandedCreatives] = useState<Array<number>>([]);

  const {
    isArchived,
    isDynamicApproval,
    isCreativeActionable,
    isCreativeInStatus,
    areAllCreativeInStatus,
    updateItemStatus,
    updateAllItemStatus,
  } = useChangeRequestDetailsHelper();

  const toggleCreativeExpansionState = (action: ExpandAction) => {
    if (action.type === 'all') {
      setExpandedCreatives(prev => {
        const isExpanded = prev.length === creativeMapping?.length;
        return isExpanded ? [] : creativeMapping?.map(item => item.id) ?? [];
      });
    } else {
      setExpandedCreatives(prev => {
        const isExpanded = prev.includes(action.id);
        return isExpanded ? prev.filter(id => id !== action.id) : [...prev, action.id];
      });
    }
  };

  return (
    <div className={styles.container}>
      <ApprovalContainerAccordion
        title={`Total Creatives (${creativeMapping?.length})`}
        actionable={!isArchived && !isDynamicApproval}
        approvedAll={areAllCreativeInStatus(adItemId, StatusType.Active)}
        rejectedAll={areAllCreativeInStatus(adItemId, StatusType.Denied)}
        onActionClick={status => updateAllItemStatus({ adItemId, adItemName, status })}
        isExpanded={creativeMapping?.length === expandedCreatives.length}
        onExpandClick={() => toggleCreativeExpansionState({ type: 'all' })}
      />
      {sortArrayV2(creativeMapping ?? [], 'name')?.map(item => (
        <ApprovalAccordion
          {...item}
          key={item.id}
          actionable={isCreativeActionable(item)}
          approved={isCreativeInStatus(item, adItemId, StatusType.Active)}
          rejected={isCreativeInStatus(item, adItemId, StatusType.Denied)}
          isExpanded={expandedCreatives.includes(item.id)}
          handleActionClick={status => updateItemStatus({ adItemId, creativeId: item.id, status })}
          handleExpandClick={() => toggleCreativeExpansionState({ type: 'toggle', id: item.id })}
        >
          <ApprovalCreativeDetails creativeId={`${item.id}`} {...item} />
        </ApprovalAccordion>
      ))}
    </div>
  );
};

export default ApprovalAdItemCreatives;
