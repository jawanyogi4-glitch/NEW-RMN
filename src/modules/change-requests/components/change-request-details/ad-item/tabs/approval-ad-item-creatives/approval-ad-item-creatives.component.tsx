import { StatusType } from 'types';
import { useMemo, useState } from 'react';
import { sortArrayV2 } from '@/common/helpers';
import { ChangeRequestItemMapping } from '@/modules/change-requests/provider/change-request-details.provider';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import { buildBidMultiplierApprovalCreatives } from '@/modules/change-requests/helpers/bid-multiplier-change-request.helper';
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
    isBidMultiplierChangeRequest,
    isCreativeActionable,
    isCreativeInStatus,
    areAllCreativeInStatus,
    getCreativeLevelBidMultiplierChangesForAdItem,
    updateItemStatus,
    updateAllItemStatus,
  } = useChangeRequestDetailsHelper();

  const creativeBidMultiplierChanges = isBidMultiplierChangeRequest
    ? getCreativeLevelBidMultiplierChangesForAdItem(adItemId)
    : [];

  const visibleCreatives = useMemo(() => {
    if (!isBidMultiplierChangeRequest) {
      return creativeMapping ?? [];
    }

    return buildBidMultiplierApprovalCreatives(creativeBidMultiplierChanges, creativeMapping ?? []);
  }, [creativeBidMultiplierChanges, creativeMapping, isBidMultiplierChangeRequest]);

  const toggleCreativeExpansionState = (action: ExpandAction) => {
    if (action.type === 'all') {
      setExpandedCreatives(prev => {
        const isExpanded = prev.length === visibleCreatives.length;
        return isExpanded ? [] : visibleCreatives.map(item => item.id) ?? [];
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
        title={`Total Creatives (${visibleCreatives.length})`}
        actionable={!isArchived && (isBidMultiplierChangeRequest || !isDynamicApproval)}
        approvedAll={areAllCreativeInStatus(adItemId, StatusType.Active)}
        rejectedAll={areAllCreativeInStatus(adItemId, StatusType.Denied)}
        onActionClick={status => updateAllItemStatus({ adItemId, adItemName, status })}
        isExpanded={visibleCreatives.length === expandedCreatives.length}
        onExpandClick={() => toggleCreativeExpansionState({ type: 'all' })}
      />
      {sortArrayV2(visibleCreatives, 'name')?.map(item => (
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
          <ApprovalCreativeDetails creativeId={`${item.id}`} adItemId={adItemId} {...item} />
        </ApprovalAccordion>
      ))}
    </div>
  );
};

export default ApprovalAdItemCreatives;
