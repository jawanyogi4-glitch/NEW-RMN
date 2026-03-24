import React from 'react';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { StatusType } from 'types';
import { sortArrayV2 } from '@/common/helpers';
import ROUTES from '@/common/routes';
import PageHeader from '@/components/page-header/page-header.component';
import { handleNavigateBack } from '@/common/routing-helper';
import useChangeRequestDetailsHelper from '../../provider/change-request-details.hook';
import styles from './change-request-details.module.scss';
import ApprovalCampaignDetails from './common/approval-campaign-details/approval-campaign-details.component';
import ApprovalContainerAccordion from './common/approval-container-accordion/approval-container-accordion.component';
import ApprovalAccordion from './common/approval-accordion/approval-accordion.component';
import ApprovalAdItemDetails from './ad-item/approval-ad-item-details.component';
interface TChangeRequestDetails {}

const ChangeRequestDetails: React.FC<TChangeRequestDetails> = () => {
  const router = useRouter();
  const {
    isDynamicApproval,
    isArchived,
    originalRequest,
    expandedAdItems,
    isSubmitDisabled,
    updateItemStatus,
    updateAllItemStatus,
    toggleAdItemExpansionState,
    isAdItemActionable,
    isAdItemInStatus,
    areAllAdItemInStatus,
    handleSubmitChangeRequest,
  } = useChangeRequestDetailsHelper();

  const isAllActionable =
    !isArchived &&
    !isDynamicApproval &&
    originalRequest?.adItemMapping?.some(item => item.status === StatusType.Pending);

  const adItemMapping = isArchived ? originalRequest?.initialAdItemMapping : originalRequest?.adItemMapping;

  return (
    <div className={styles.container} data-testid="change-request-drawer">
      <PageHeader
        title="Request Details"
        breadcrumbs={[{ url: ROUTES.APPROVAL_REQUEST.BASE, label: 'Approval Request' }, { label: 'Campaign' }]}
        showBackButton
        ActionComponent={() =>
          !isArchived ? (
            <div className={styles.header_actions}>
              <Button
                label="Cancel"
                variant="text-only"
                size="small"
                onClick={() => handleNavigateBack(router, ROUTES.APPROVAL_REQUEST.BASE)}
              />
              <Button
                data-testid="continue-action"
                label="Confirm"
                size="small"
                disabled={isSubmitDisabled}
                onClick={handleSubmitChangeRequest}
              />
            </div>
          ) : null
        }
      />
      <div className={styles.body_container}>
        <ApprovalCampaignDetails />
        <div className={styles.sections_container}>
          {!isDynamicApproval && !isArchived && (
            <div className={styles.notes_container}>
              <Typography color={carterColors['text-800']} variant="caption-regular">
                Note: This section lists all Ad Items and the creatives linked to them. Approve or reject each Ad item
                and Creative manually, or use Approve All / Reject All for quick action.
              </Typography>
            </div>
          )}
          {Number(adItemMapping?.length) > 0 ? (
            <ApprovalContainerAccordion
              title={`Total Ad Item (${adItemMapping?.length || 0})`}
              isExpanded={expandedAdItems.length === (adItemMapping?.length || 0)}
              onExpandClick={() => toggleAdItemExpansionState({ type: 'all' })}
              actionable={isAllActionable}
              approvedAll={areAllAdItemInStatus(StatusType.Active)}
              rejectedAll={areAllAdItemInStatus(StatusType.Denied)}
              onActionClick={status => updateAllItemStatus({ status })}
            />
          ) : (
            <Typography textAlign="center">This change request doesn't include any Ad Items or Creatives</Typography>
          )}
          {sortArrayV2(adItemMapping ?? [], 'name')?.map(item => (
            <ApprovalAccordion
              {...item}
              key={item.id}
              isExpanded={expandedAdItems.includes(item.id)}
              actionable={isAdItemActionable(item)}
              approved={isAdItemInStatus(item, StatusType.Active)}
              rejected={isAdItemInStatus(item, StatusType.Denied)}
              handleActionClick={status => updateItemStatus({ adItemId: item.id, status })}
              handleExpandClick={() => toggleAdItemExpansionState({ type: 'toggle', id: item.id })}
            >
              <ApprovalAdItemDetails {...item} />
            </ApprovalAccordion>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ChangeRequestDetails;
