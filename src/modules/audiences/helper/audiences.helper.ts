import { useEffect } from 'react';
import { NextRouter } from 'next/router';
import ROUTES from '@/common/routes';
import SessionStorageService, { SESSION_STORAGE_KEYS } from '@/services/storage/session-storage.service';

const sessionStorageService = new SessionStorageService();

const AudienceTabs = {
  ON_SITE_COHORTS: 'on-site-cohorts',
  UNIFIED_COHORTS: 'unified-cohorts',
  KEY_VALUES: 'key-values',
};

export const getAudienceTabInfo = (tab: string) => {
  switch (tab) {
    case AudienceTabs.KEY_VALUES:
      return {
        title: 'Key/Values',
        description: 'Create and manage the key/values you target across campaigns.',
      };
    case AudienceTabs.UNIFIED_COHORTS:
      return {
        title: 'Unified Cohorts',
        description: 'Create and manage the unified cohorts you target across campaigns.',
      };
    case AudienceTabs.ON_SITE_COHORTS:
    default:
      return {
        title: 'On-site Cohorts',
        description: 'Create and manage the on-site cohorts you target across campaigns.',
      };
  }
};

// Hook: Clear audience draft from sessionStorage when navigating away from
// cohort form/canvas routes. Keeps draft intact while moving between these pages.
export const useClearAudienceDraftOnNavigate = (router: NextRouter) => {
  useEffect(() => {
    const allowedSnippets = [ROUTES.AUDIENCE.AUDIENCE_ADD, ROUTES.AUDIENCE.EDIT, ROUTES.AUDIENCE.CANVAS];
    const handleRouteChangeStart = (url: string) => {
      const pathname = url.split('?')[0];
      const isAllowed = allowedSnippets.some(snippet => pathname.includes(snippet));
      if (!isAllowed) {
        sessionStorageService.removeItem(SESSION_STORAGE_KEYS.AUDIENCE_WORKFLOW_DATA);
      }
    };
    router.events.on('routeChangeStart', handleRouteChangeStart);
    return () => {
      router.events.off('routeChangeStart', handleRouteChangeStart);
    };
  }, [router.events]);
};
