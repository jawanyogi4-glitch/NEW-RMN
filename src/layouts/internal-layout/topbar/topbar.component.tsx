import { Bell, CircleCheckBig, Clock, MenuIcon, PanelLeftClose, Sparkles } from 'lucide-react';
import { useRouter } from 'next/router';
import { useSelector } from 'react-redux';
import { Tooltip } from 'shyftlabs-dsl';
import useAccount from '@/contexts/account/account-data.hook';
import useApprovalRequestCount from '@/contexts/approval-request/approval-request.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import useNotificationCount from '@/contexts/notification/notification.hook';
import useReleaseNotes from '@/contexts/release-notes/release-notes.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { Drawer } from '@/lib/material-ui';
import Notifications from '@/modules/notifications/container/notifications.container';
import ROUTES from '@/common/routes';
import { toggleHeaderbarCollapsIcon, toggleNotificationDrawer, toggleSidebar } from '@/redux/actions';
import { IRootState } from '@/redux/reducers';
import ChatAgentDrawer from './components/chat-agent-drawer/chat-agent-drawer.component';
import TopBarButton from './components/topbar-button/topbar-button.component';
import AskCarterCta from './components/ask-carter-cta/ask-carter-cta.component';
import styles from './topbar.module.scss';
import GlobalSearchbar from './components/global-searchbar/global-searchbar.component';
import useTopbarHelper from './helper/topbar.helper';

const TopBar: React.FC = () => {
  const router = useRouter();
  const { client } = useConfigs();
  const { timeZone } = useAccount();
  const { showChatAgent } = useChatAgent();
  const { platformScope } = useAccountFeatures();
  const { notificationCount } = useNotificationCount();
  const { requestCount } = useApprovalRequestCount();
  const {
    enableReleaseNotes,
    enableChatAgent,
    enableNotification,
    enableApprovalRequest,
    hasSearchPermission,
    isMobile,
  } = useTopbarHelper();

  const { showReleaseNotes, releaseCount } = useReleaseNotes();

  const {
    notificationDrawer: isNotificationDrawerVisible,
    headerbarCollapsIcon: desktopSidebarState,
    sidebar: isSidebarOpen,
  } = useSelector((state: IRootState) => state.common);

  const handleNotificationToggle = (toggle: boolean) => {
    toggleNotificationDrawer(toggle);
  };

  const notificationButton = enableNotification ? (
    <TopBarButton
      icon={<Bell size={20} />}
      tooltip="Notifications"
      testId="notification-bell-button"
      badgeCount={notificationCount}
      onClick={() => handleNotificationToggle(true)}
    />
  ) : null;

  return (
    <>
      <div className={`${styles.container} ${isMobile ? styles.mobile : ''}`}>
        <div className={styles.brand_section}>
          {isMobile ? (
            <MenuIcon className={styles.menu_icon} size={24} onClick={() => toggleSidebar(!isSidebarOpen)} />
          ) : (
            <PanelLeftClose
              size={24}
              className={styles.collapse_icon}
              data-toggle={desktopSidebarState}
              onClick={() => toggleHeaderbarCollapsIcon(!desktopSidebarState)}
            />
          )}
          <div className={styles.vertical_divider} />
          <div className={styles.logo}>
            <img src={client?.invertLogo} className={styles.logo_img} alt="Client Logo" />
          </div>
        </div>

        {!isMobile && (
          <div className={styles.search_section}>
            {platformScope.onsite && (
              <Tooltip
                title={
                  !hasSearchPermission
                    ? "Search is disabled. You don't have the required permission to use this feature"
                    : undefined
                }
              >
                <GlobalSearchbar disabled={!hasSearchPermission} />
              </Tooltip>
            )}
            {enableChatAgent && <AskCarterCta onClick={showChatAgent} />}
          </div>
        )}

        <div className={styles.actions_section}>
          {isMobile ? (
            notificationButton
          ) : (
            <>
              {enableReleaseNotes && (
                <TopBarButton
                  icon={<Sparkles size={20} />}
                  label="What's New"
                  testId="release-notes-button"
                  badgeCount={releaseCount}
                  onClick={showReleaseNotes}
                />
              )}

              {enableApprovalRequest && (
                <TopBarButton
                  icon={<CircleCheckBig size={20} />}
                  tooltip="Approval Requests"
                  testId="approval-tab-button"
                  badgeCount={requestCount}
                  onClick={() => router.push(ROUTES.APPROVAL_REQUEST.BASE)}
                />
              )}

              {notificationButton}

              <TopBarButton icon={<Clock size={20} />} label={timeZone?.replace(/_/g, ' ')} testId="timezone-display" interactive={false} />
            </>
          )}
        </div>
      </div>

      <ChatAgentDrawer />

      <Drawer anchor="right" onClose={() => handleNotificationToggle(false)} open={isNotificationDrawerVisible}>
        <Notifications />
      </Drawer>
    </>
  );
};

export default TopBar;
