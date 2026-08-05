import React, { PropsWithChildren, useEffect, useRef } from 'react';
import type { NextPage } from 'next';
import { useRouter } from 'next/router';
import { ThemeProvider, createTheme } from '@mui/material';
import Head from 'next/head';
import AuthPrerequisiteBoundary from '@/components/auth-prerequisite-boundary/auth-prerequisite-boundary.component';
import TutorialBoundary from '@/components/tutorial-boundary/tutorial-boundary.component';
import theme, { colors } from '@/lib/material-ui/theme';
import useAccount from '@/contexts/account/account-data.hook';
import UserDataProvider from '@/contexts/user-data/user-data.provider';
import AccountDataProvider from '@/contexts/account/account-data.provider';
import NotificationCountProvider from '@/contexts/notification/notification.provider';
import ApprovalRequestCountProvider from '@/contexts/approval-request/approval-request.provider';
import ReleaseNotesProvider from '@/contexts/release-notes/release-notes.provider';
import CarterAnalyticsProvider from '@/contexts/form-tracking/carter-analytics.provider';
import ChatAgentProvider from '@/contexts/chat-agent/chat-agent.provider';
import { useCrossTabListener } from '@/common/hooks/useCrossTabListener';
import styles from './internal-layout.module.scss';
import TopBar from './topbar/topbar.component';
import Sidebar from './sidebar/sidebar.component';

interface Props {
  noInset?: boolean;
  noPadding?: boolean;
  noPaper?: boolean;
  hideSidebar?: boolean;
  head?: {
    title?: string;
    description?: string;
  };
}

const InternalLayout: NextPage<PropsWithChildren<Props>> = props => {
  const { children, head, hideSidebar } = props;
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const pathnameRef = useRef(router.asPath.split('?')[0]);

  const { account } = useAccount();
  useCrossTabListener();

  useEffect(() => {
    const scrollToTop = () => {
      contentRef.current?.scrollTo({ top: 0, left: 0 });
      window.scrollTo(0, 0);
    };

    const handleRouteChange = (url: string) => {
      const nextPathname = url.split('?')[0];
      if (nextPathname !== pathnameRef.current) {
        scrollToTop();
        pathnameRef.current = nextPathname;
      }
    };

    router.events.on('routeChangeComplete', handleRouteChange);
    return () => {
      router.events.off('routeChangeComplete', handleRouteChange);
    };
  }, [router.events]);

  const theme1 = createTheme(theme, {
    palette: {
      primary: {
        main: account?.primaryColor ?? colors.primaryDefault,
      },
    },
  });

  return (
    <>
      <Head>
        <title>{head?.title || 'RMN Dashboard'}</title>
        <meta name="description" content={head?.description || 'RMN Dashboard'} />
      </Head>
      <UserDataProvider>
        <TutorialBoundary>
          <AuthPrerequisiteBoundary>
            <AccountDataProvider>
              <NotificationCountProvider>
                <ApprovalRequestCountProvider>
                  <ReleaseNotesProvider>
                    <CarterAnalyticsProvider>
                      <ChatAgentProvider>
                        <ThemeProvider theme={theme1}>
                          <TopBar />
                          <div className={styles.container}>
                            {!hideSidebar && <Sidebar />}
                            <div ref={contentRef} className={styles.content}>
                              {children}
                            </div>
                          </div>
                        </ThemeProvider>
                      </ChatAgentProvider>
                    </CarterAnalyticsProvider>
                  </ReleaseNotesProvider>
                </ApprovalRequestCountProvider>
              </NotificationCountProvider>
            </AccountDataProvider>
          </AuthPrerequisiteBoundary>
        </TutorialBoundary>
      </UserDataProvider>
    </>
  );
};

export default InternalLayout;
