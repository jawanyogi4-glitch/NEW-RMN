import React, { useState, useEffect, useRef, useMemo } from 'react';
import Image from 'next/image';
import {
  Bell,
  BookmarkIcon,
  CircleCheckBig,
  Menu,
  PanelRightClose,
  PanelLeftClose,
  GalleryVertical,
  WalletCards,
} from 'lucide-react';
import router from 'next/router';
import { Button, carterColors, CarterInput, Tooltip } from 'shyftlabs-dsl';
import { useSelector } from 'react-redux';
import { Drawer, Popover } from '@/lib/material-ui';
import Notifications from '@/modules/notifications/container/notifications.container';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import MagnifyingGlass from '@/assets/images/magnifying_glass.svg';
import { clearLocalStorage, windowRedirection } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { toggleHeaderbarCollapsIcon, toggleNotificationDrawer, toggleSidebar } from '@/redux/actions';
import { IRootState } from '@/redux/reducers';
import SearchComponent from '@/components/search-tab-component/search.component';
import environments from '@/common/environments';
import { AUTH_PROVIDER, ROUTE_REFS } from '@/common/constants';
import AuthService from '@/services/auth/auth-service';
import useNotificationCount from '@/contexts/notification/notification.hook';
import useApprovalRequestCount from '@/contexts/approval-request/approval-request.hook';
import { crossTabSyncService, CrossTabEventType } from '@/services/cross-tab-sync/cross-tab-sync.service';
import useReleaseNotes from '@/contexts/release-notes/release-notes.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import EllipseIcon from '@/assets/images/chat-agent/Ellipse.svg';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import TopBarActions from '@/layouts/internal-layout/topbar/components/top-bar-actions/top-bar-actions.component';
import { TopBarActionItemProps, TopBarVariant } from '@/types/topbar';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import styles from '../topbar/topbar.module.scss';
import UserProfile from './components/user-profile/user-profile.component';
import IconBadge from './components/icon-badge/icon-badge.component';
import ChatAgentDrawer from './components/chat-agent-drawer/chat-agent-drawer.component';

const TopBar: React.FC = () => {
  const { client } = useConfigs();
  const logoSrc = client?.invertLogo;
  const { hasFullAccess } = useCampaignPermission();
  const [variant, setVariant] = useState<TopBarVariant>(TopBarVariant.FULL);
  const globalSearchAE = useRef<HTMLElement | null>(null);
  const [isGlobalSearchVisible, setIsGlobalSearchVisible] = useState<boolean>(false);
  const [topBarActionsEl, setTopBarActionsEl] = useState<null | HTMLElement>(null);
  const { user, isPublisher, isAdvertiser, permission } = useUser();
  const { enableReleaseNotes, enableChatAgent } = useFeatureFlag();
  const { platformScope } = useAccountFeatures();
  const hasApprovalRequestAccess = permission?.APPROVAL_REQUESTS.fullAccess || permission?.APPROVAL_REQUESTS.viewAccess;
  const hasSearchPermission =
    !permission?.AD_INVENTORY_PLACEMENTS.noAccess ||
    (isPublisher && !permission?.ALL_PUBLISHER_CAMPAIGNS.noAccess) ||
    (isAdvertiser && !permission?.ALL_ADVERTISER_CAMPAIGNS.noAccess);

  const isNotificationDrawerVisible = useSelector((state: IRootState) => state.common.notificationDrawer);
  const { headerbarCollapsIcon: desktopSidebarState, sidebar: mobileSidebarState } = useSelector(
    (state: IRootState) => state.common,
  );

  useEffect(() => {
    const { FULL, MEDIUM, COMPACT } = TopBarVariant;
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setVariant(FULL);
      } else if (window.innerWidth >= 768) {
        setVariant(MEDIUM);
      } else {
        setVariant(COMPACT);
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const NotificationDrawerHandler = (toggle: boolean) => {
    toggleNotificationDrawer(toggle);
  };

  const { notificationCount } = useNotificationCount();
  const { requestCount } = useApprovalRequestCount();
  const { showChatAgent } = useChatAgent();
  const { showReleaseNotes, releaseCount } = useReleaseNotes();

  const logout = () => {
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

  const availableActions = useMemo(() => {
    const actions: TopBarActionItemProps[] = [];
    if (hasFullAccess) {
      actions.push({
        name: 'New On-Site Campaign',
        icon: <GalleryVertical />,
        route: ROUTES.CAMPAIGN.ADD,
      });
    }
    if (permission?.OFFSITE_CAMPAIGNS.fullAccess) {
      actions.push({
        name: 'New Off-Site Campaign',
        icon: <GalleryVertical />,
        route: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_CREATE,
      });
    }

    if (permission?.WALLET.fullAccess || permission?.WALLET.manageWallet) {
      actions.push({
        name: 'New Wallet',
        icon: <WalletCards />,
        route: ROUTES.WALLET.ADD_WALLET,
      });
    }
    return actions;
  }, [permission, hasFullAccess]);

  return (
    <div className={styles.topbar}>
      <div className={styles.inner}>
        {[TopBarVariant.MEDIUM, TopBarVariant.FULL].includes(variant) && (
          <div
            className={styles.panelRightIcon}
            onClick={() => toggleHeaderbarCollapsIcon(!desktopSidebarState)}
            style={{ cursor: 'pointer' }}
            role="button"
            tabIndex={0}
          >
            {!desktopSidebarState ? <PanelLeftClose size={20} /> : <PanelRightClose size={20} />}
          </div>
        )}
        <div className={styles.panelDivider}></div>
        <div className={`${styles.logo} ${variant === TopBarVariant.COMPACT ? styles.logoCompact : ''}`}>
          <img src={logoSrc} alt="Logo" width={73} height={24} />
        </div>

        {variant === TopBarVariant.COMPACT && (
          <button className={styles.iconButton} onClick={() => toggleSidebar(!mobileSidebarState)}>
            <Menu size={24} />
          </button>
        )}

        {platformScope.onsite && (
          <Tooltip
            title={
              !hasSearchPermission
                ? "Search is disabled. You don't have the required permission to use this feature"
                : undefined
            }
          >
            <div className={styles.search}>
              <CarterInput
                placeholder="Search"
                type="text"
                width="100%"
                disabled={!hasSearchPermission}
                height={28}
                value=""
                iconProps={{
                  end: [
                    {
                      icon: <Image src={MagnifyingGlass} width={12} height={12} alt="search" />,
                    },
                  ],
                }}
                style={{
                  height: 32,
                }}
                onClick={({ currentTarget }) => {
                  globalSearchAE.current = currentTarget;
                  setIsGlobalSearchVisible(true);
                }}
              />
            </div>
          </Tooltip>
        )}

        {/* {shouldShowCreateNew && (
          <Button
            size="small"
            icon={<PlusIcon />}
            iconPosition="left"
            label="Create New"
            data-testid="campaign-create-new-button"
            variant="tertiary"
            onClick={e => setTopBarActionsEl(e.currentTarget)}
          />
        )} */}
        {variant === TopBarVariant.FULL && user && (
          <div className={styles.right}>
            <div className={styles.icons_wrapper}>
              {enableReleaseNotes && (
                <IconBadge
                  tooltip="Whats New"
                  onClick={showReleaseNotes}
                  testId="approval-tab-button"
                  count={releaseCount}
                  badgeProps={{
                    backgroundColor: carterColors['red-500'],
                    color: carterColors['grey-100'],
                  }}
                >
                  <BookmarkIcon size={16} />
                </IconBadge>
              )}

              {platformScope.onsite && (
                <>
                  {variant === TopBarVariant.FULL && isPublisher && hasApprovalRequestAccess && (
                    <IconBadge
                      tooltip="Approval Requests"
                      onClick={() => router.push(ROUTES.APPROVAL_REQUEST.BASE)}
                      testId="approval-tab-button"
                      count={requestCount}
                    >
                      <CircleCheckBig size={16} />
                    </IconBadge>
                  )}

                  <IconBadge
                    tooltip="Notifications"
                    onClick={() => NotificationDrawerHandler(true)}
                    testId="notification-bell-button"
                    count={notificationCount}
                  >
                    <Bell size={16} />
                  </IconBadge>
                </>
              )}
            </div>
            {(platformScope.onsite || enableReleaseNotes) && <div className={styles.divider} />}
            {enableChatAgent && (
              <Button
                className={styles.ask_carter_button}
                size="small"
                iconPosition="left"
                icon={<Image src={EllipseIcon} width={18} height={18} alt="Carter AI" />}
                label="Ask Carter"
                onClick={showChatAgent}
              />
            )}
            <UserProfile logout={logout} />
          </div>
        )}

        {[TopBarVariant.MEDIUM, TopBarVariant.COMPACT].includes(variant) && platformScope.onsite && (
          <div className={styles.right}>
            <IconBadge
              tooltip="Notifications"
              onClick={() => NotificationDrawerHandler(true)}
              testId="notification-bell-button"
              count={notificationCount}
            >
              <Bell size={16} />
            </IconBadge>
          </div>
        )}
      </div>

      <Popover
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        onClose={() => setIsGlobalSearchVisible(false)}
        open={!!globalSearchAE && isGlobalSearchVisible}
        anchorEl={globalSearchAE.current}
        sx={{ zIndex: 999, marginTop: -2 }}
        slotProps={{
          paper: {
            sx() {
              return {
                width: '60%',
              };
            },
          },
        }}
      >
        <SearchComponent closePopup={() => setIsGlobalSearchVisible(false)} />
      </Popover>

      <ChatAgentDrawer />

      <Popover
        anchorEl={topBarActionsEl}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        open={Boolean(topBarActionsEl)}
        onClose={() => setTopBarActionsEl(null)}
      >
        <TopBarActions actionList={availableActions} />
      </Popover>

      <Drawer anchor="right" onClose={() => NotificationDrawerHandler(false)} open={isNotificationDrawerVisible}>
        <Notifications />
      </Drawer>
    </div>
  );
};

export default TopBar;
