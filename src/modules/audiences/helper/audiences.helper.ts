import { useEffect } from 'react';
import { NextRouter } from 'next/router';
import ROUTES from '@/common/routes';
import SessionStorageService, { SESSION_STORAGE_KEYS } from '@/services/storage/session-storage.service';

const sessionStorageService = new SessionStorageService();

export const AudienceTabs = {
  AUDIENCES: 'Audiences',
  KEY: 'Key/Values',
};

export const AudienceTabTitle = (tab: string) => {
  switch (tab) {
    case 'key/values':
      return {
        title: 'Key/Values',
        route: ROUTES.AUDIENCE.KEY_VALUES,
      };
    default:
      return {
        title: 'Audiences',
        route: ROUTES.AUDIENCE.BASE,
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
