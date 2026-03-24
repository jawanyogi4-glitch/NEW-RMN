import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { crossTabSyncService, CrossTabEventType } from '@/services/cross-tab-sync/cross-tab-sync.service';
import ROUTES from '@/common/routes';
import useUser from '@/contexts/user-data/user-data.hook';

export const useCrossTabListener = () => {
  const router = useRouter();
  const { refetchUser } = useUser();

  useEffect(() => {
    const unsubscribeAccountSwitch = crossTabSyncService.subscribe(CrossTabEventType.ACCOUNT_SWITCH, () => {
      if (router.asPath === ROUTES.DASHBOARD) {
        router.reload();
      } else {
        refetchUser();
        router.replace(ROUTES.DASHBOARD);
      }
    });

    const unsubscribeLogout = crossTabSyncService.subscribe(CrossTabEventType.LOGOUT, () => {
      if (globalThis.window !== undefined) {
        globalThis.window.location.href = ROUTES.AUTH.LOGOUT;
      }
    });

    return () => {
      unsubscribeAccountSwitch();
      unsubscribeLogout();
    };
  }, [router]);
};
