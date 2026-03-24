import { useContext } from 'react';
import { NotificationCountContext } from './notification.provider';

const useNotificationCount = () => useContext(NotificationCountContext);

export default useNotificationCount;
