import { useSelector } from 'react-redux';
import { Sidebar as CarterSidebar, SidebarProps } from 'carter-dsl';
import { getCookie, setCookie } from 'cookies-next';
import { useRouter } from 'next/router';
import { Drawer } from '@/lib/material-ui';
import { IRootState } from '@/redux/reducers';
import useUser from '@/contexts/user-data/user-data.hook';
import useAccount from '@/contexts/account/account-data.hook';
import { toggleSidebar } from '@/redux/actions';
import { CrossTabEventType, crossTabSyncService } from '@/services/cross-tab-sync/cross-tab-sync.service';
import { clearLocalStorage, windowRedirection } from '@/common/helpers';
import environments from '@/common/environments';
import { ACCOUNT_ID_COOKIE, AUTH_PROVIDER, ROUTE_REFS } from '@/common/constants';
import ROUTES from '@/common/routes';
import AuthService from '@/services/auth/auth-service';
import StorageService from '@/services/storage/storage.service';
import styles from './sidebar.module.scss';
import { useSidebarSections } from './helper/sidebar.helper';

const Sidebar: React.FC = () => {
  const { sections, activeId } = useSidebarSections();
  const { user, refetchUser } = useUser();
  const { account } = useAccount();
  const { reload, replace, asPath } = useRouter();
  const currentAccountId = getCookie(ACCOUNT_ID_COOKIE) || user?.accountId;

  const { sidebar, headerbarCollapsIcon: isSidebarCollapsed } = useSelector((state: IRootState) => state.common);

  const onSignOut = () => {
    crossTabSyncService.broadcast(CrossTabEventType.LOGOUT);
    clearLocalStorage();
    switch (environments.AUTH_PROVIDER) {
      case AUTH_PROVIDER.auth0:
        windowRedirection(ROUTE_REFS.auth0.logout);
        break;
      case AUTH_PROVIDER.authentik:
        windowRedirection(ROUTE_REFS.authentik.logout);
        break;
      case AUTH_PROVIDER.rmn:
        new AuthService().manualLogout({});
        windowRedirection(ROUTES.AUTH.LOGIN);
        break;
    }
  };

  const handleAccountChange = (accountId: string) => {
    if (currentAccountId !== accountId) {
      const storageService = new StorageService();
      storageService.removeStorage('JOB_ID');
      storageService.removeStorage('EXPORT_BULK_JOB_ID');
      setCookie(ACCOUNT_ID_COOKIE, accountId);

      crossTabSyncService.broadcast(CrossTabEventType.ACCOUNT_SWITCH, {
        accountId: accountId ?? undefined,
        userId: user?.id,
      });
      if (asPath === ROUTES.DASHBOARD) {
        reload();
      } else {
        refetchUser();
        replace(ROUTES.DASHBOARD);
      }
    }
  };

  const getSidebarProps = (isMobile?: boolean): SidebarProps => ({
    className: isMobile ? styles.sidebar_mobile : styles.sidebar,
    expanded: !isSidebarCollapsed,
    activeId,
    sections,
    profile: {
      email: user?.email ?? '',
      name: user?.name ?? '',
      workspace: account?.name ?? '',
      activeAccountId: account?.id ?? '',
      accounts:
        user?.allowedAccounts?.map(account => ({
          id: account?.id ?? '',
          name: account?.name ?? '',
          logo: account?.logoUrl ?? '',
          onClick: handleAccountChange,
        })) ?? [],
      menuVariant: isMobile ? 'dropdown' : 'flyout',
      onSignOut,
    },
  });

  return (
    <div className={styles.wrapper}>
      <CarterSidebar {...getSidebarProps()} />
      <Drawer open={sidebar} onClose={() => toggleSidebar(false)} anchor="left">
        <CarterSidebar {...getSidebarProps(true)} />
      </Drawer>
    </div>
  );
};

export default Sidebar;
