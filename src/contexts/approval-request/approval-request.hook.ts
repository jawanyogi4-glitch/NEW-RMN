import { useContext } from 'react';
import { ApprovalRequestCountContext } from './approval-request.provider';

const useApprovalRequestCount = () => useContext(ApprovalRequestCountContext);

export default useApprovalRequestCount;
