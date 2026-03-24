import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import ChangeRequestService from '@/services/change-request/change-request.service';
import { NextPageWithLayout } from '@/types/common';
import { CarterAnalyticsHelper } from '@/common/carter-analytics.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useNotificationCount from '@/contexts/notification/notification.hook';
import useApprovalRequestCount from '@/contexts/approval-request/approval-request.hook';
import ROUTES from '@/common/routes';
import { handleNavigateBack } from '@/common/routing-helper';
import ChangeRequestDetails from '../components/change-request-details/change-request-details.component';
import ChangeRequestDetailsProvider, {
  CombinedChangeRequestSubmitType,
} from '../provider/change-request-details.provider';

const ChangeRequestsDetails: NextPageWithLayout = () => {
  const router = useRouter();
  const { user } = useUser();
  const { showAlert } = useAlert();
  const { refetchNotificationCount } = useNotificationCount();
  const { refetchRequestCount } = useApprovalRequestCount();
  const changeRequestService = useMemo(() => new ChangeRequestService(), []);
  const requestId = router?.query?.requestId as string;

  const {
    data: requestDetails,
    isLoading,
    isValidating,
  } = useSWR({ key: 'request-details', requestId }, payload =>
    requestId ? changeRequestService.getChangeRequestById(payload.requestId) : undefined,
  );

  if (isLoading || isValidating) {
    return null;
  }

  const handleSubmit = async (options: CombinedChangeRequestSubmitType) => {
    const { type, input: changeRequest } = options;
    let isTaskCompleted: boolean = false;
    if (type === 'normal') {
      CarterAnalyticsHelper.changeRequestApprovalEvent(changeRequest, {
        user_id: user?.email,
        advertiser_name: requestDetails?.data?.changeRequestById?.advertiserName,
      });
      const response = await changeRequestService.approveChangeRequest({
        id: requestId,
        changeRequest,
      });
      isTaskCompleted = !!response?.approveChangeRequest?.id;
    }
    if (type === 'dynamic') {
      const response = await changeRequestService.approveChangeRequestUnderReview(changeRequest);
      isTaskCompleted = !!response?.approveChangeRequestUnderReview?.id;
    }
    if (isTaskCompleted) {
      showAlert(`Change Request processed successfully`, AlertVariant.SUCCESS, 'approval-success-message');
      refetchNotificationCount();
      refetchRequestCount();
      handleNavigateBack(router, ROUTES.APPROVAL_REQUEST.BASE);
    }
  };

  return (
    <ChangeRequestDetailsProvider changeRequest={requestDetails?.data?.changeRequestById} onSubmit={handleSubmit}>
      <ChangeRequestDetails />
    </ChangeRequestDetailsProvider>
  );
};

ChangeRequestsDetails.getLayout = page => {
  return <InternalLayout head={{ title: 'Campaign Request' }}>{page}</InternalLayout>;
};

export default ChangeRequestsDetails;
