import { useCallback, useEffect, useMemo, useState } from 'react';
import { shallowEqual, useSelector } from 'react-redux';
import { isObject, isBoolean } from 'lodash';
import { Maybe } from 'types';
import { FileCheck } from 'lucide-react';
import { carterColors } from 'shyftlabs-dsl';
import { NextRouter } from 'next/router';
import { useMediaQuery } from '@/lib/material-ui';
import {
  AwardIcon,
  BoxIcon,
  ChartNetworkIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  HomeIcon,
  SendIcon,
  SettingsIcon,
  UsersIcon,
  WalletIcon,
} from '@/lib/icons';

import { ChannelIntegrationIcon } from '@/assets/jsx-icons/channelIntegrations.icon';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import { ICommonState, IRootState } from '@/redux/reducers';
import LookerInsightService from '@/services/looker-insights/looker-insights.service';
import ROUTES from '@/common/routes';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { menuItem } from '../types/typings';

const useMobileMediaQuery = () => useMediaQuery(`(min-width: 320px) and (max-width: 767px)`);

const useSidebarInsightsHelper = () => {
  const { permission, isAdvertiser, isPublisher } = useUser();
  const insightService = useMemo(() => new LookerInsightService(), []);
  const global_state: ICommonState = useSelector((state: IRootState) => state.common, shallowEqual);
  const { platformScope } = useAccountFeatures();

  const [insightList, setInsightList] = useState<
    Partial<{ label: Maybe<string>; id: Maybe<number>; testId: Maybe<string>; link: Maybe<string> }>[]
  >([]);

  const isInsightsGlobal =
    isBoolean(global_state.configs.showLookerTab) &&
    global_state.configs.showLookerTab &&
    permission?.INSIGHT_DASHBOARD.viewAccess;

  const isInsightsPublisher =
    isObject(global_state.configs.showLookerTab) &&
    global_state.configs.showLookerTab?.showPublisher &&
    permission?.INSIGHT_DASHBOARD.viewAccess &&
    isPublisher;

  const isInsightsAdvertiser =
    isObject(global_state.configs.showLookerTab) &&
    global_state.configs.showLookerTab?.showAdvertiser &&
    permission?.INSIGHT_DASHBOARD.viewAccess &&
    isAdvertiser;

  const isInsightsAvailable = platformScope.onsite && (isInsightsGlobal || isInsightsPublisher || isInsightsAdvertiser);

  const isCarterIntegrationsAdvertiser =
    isObject(global_state.configs.enableSocialCampaign) &&
    global_state.configs.enableSocialCampaign?.showAdvertiser &&
    isAdvertiser;
  const isCarterIntegrationsPublisher =
    isObject(global_state.configs.enableSocialCampaign) &&
    global_state.configs.enableSocialCampaign?.showPublisher &&
    isPublisher;

  const isSocialIntegrationsAvailable = isCarterIntegrationsAdvertiser || isCarterIntegrationsPublisher;

  const getInsightList = useCallback(async () => {
    if (isInsightsAvailable) {
      const response = await insightService.getInsightDashboards(
        {
          page: 1,
          limit: 10,
          sequence: true,
        },
        { silent: true },
      );
      if (response?.insightDashboards.content) {
        const list = response?.insightDashboards?.content?.map(insight => ({
          label: insight?.title,
          testId: insight?.title,
          id: insight?.id,
          link: insight?.link,
        }));
        setInsightList(list);
      }
    }
  }, [isInsightsAvailable, insightService]);

  useEffect(() => {
    getInsightList();
  }, [getInsightList]);

  return {
    isInsightsAvailable,
    insightList,
    isSocialIntegrationsAvailable,
    getInsightList,
  };
};

export const useSidebarMenuList = () => {
  const { hasViewAccess, hasFullAccess } = useCampaignPermission();
  const { permission, isPublisher } = useUser();
  const isMobile = useMobileMediaQuery();
  const { enableYieldManagement, enableSocialCampaign } = useFeatureFlag();
  const { platformScope } = useAccountFeatures();
  const hasSocialCampaignAccess =
    enableSocialCampaign && !permission?.OFFSITE_CAMPAIGNS.noAccess && platformScope.offsite;
  const hasOnsiteCampaignAccess = (hasViewAccess || hasFullAccess) && platformScope.onsite;
  const { isInsightsAvailable, insightList, getInsightList, isSocialIntegrationsAvailable } =
    useSidebarInsightsHelper();

  const hasCreativesSectionAccess = useMemo(() => {
    const onsitePermissions = hasFullAccess || hasViewAccess || !permission?.CREATIVE_TEMPLATE.noAccess;
    const offsitePermissions =
      enableSocialCampaign && !permission?.OFFSITE_CAMPAIGNS.noAccess && !permission?.CREATIVE_TEMPLATE.noAccess;

    if (platformScope.both) {
      return onsitePermissions || offsitePermissions;
    }
    if (platformScope.onsite) {
      return onsitePermissions;
    }
    if (platformScope.offsite) {
      return offsitePermissions;
    }
  }, [permission, hasViewAccess, hasFullAccess, enableSocialCampaign, platformScope]);

  const MenuItems: menuItem[] = [
    {
      id: 1,
      label: 'Dashboard',
      icon: <HomeIcon width={16} height={16} />,
      type: 'button',
      link: ROUTES.DASHBOARD,
      show: true,
      mobileOnly: true,
      testId: 'dashboard',
      assist: 'dashboard',
    },

    {
      id: 2,
      label: 'Ad Campaigns',
      icon: <ClipboardCheckIcon width={16} height={16} />,
      type: 'button',
      link: hasOnsiteCampaignAccess ? ROUTES.CAMPAIGN.BASE : ROUTES.SOCIAL_CAMPAIGNS.BASE,
      subCategories: [
        {
          id: 1,
          label: 'On-Site Campaigns',
          show: hasOnsiteCampaignAccess,
          link: ROUTES.CAMPAIGN.BASE,
          testId: 'campaigns-submenu-item',
        },
        {
          id: 2,
          label: 'Off-Site Campaigns',
          link: ROUTES.SOCIAL_CAMPAIGNS.BASE,
          show: hasSocialCampaignAccess,
          testId: 'social-campaigns',
        },
        {
          id: 3,
          label: 'Creatives',
          show: hasCreativesSectionAccess,
          link: ROUTES.CREATIVE.BASE,
          testId: 'creative-adcampaigns-section',
        },
      ],
      show: hasOnsiteCampaignAccess || hasSocialCampaignAccess,
      testId: 'campaign-menu-item',
      assist: 'campaigns',
    },
    {
      id: 3,
      label: 'Wallet',
      icon: <WalletIcon width={16} height={16} />,
      link: ROUTES.WALLET.BASE,
      show: platformScope.onsite && !permission?.WALLET.noAccess,
      testId: 'wallet',
      assist: 'wallet',
    },
    {
      id: 4,
      label: 'Inventory',
      icon: <BoxIcon width={16} height={16} />,
      link: ROUTES.INVENTORY.BASE,
      show:
        platformScope.onsite &&
        (permission?.AD_INVENTORY_PLACEMENTS.fullAccess || permission?.AD_INVENTORY_PLACEMENTS.viewAccess),
      testId: 'inventory-section',
      assist: 'inventory',
    },
    {
      id: 5,
      label: 'Advertisers',
      icon: <AwardIcon width={16} height={16} />,
      link: ROUTES.ADVERTISERS.BASE,
      show: permission?.ADVERTISER_MANAGEMENT.fullAccess || permission?.ADVERTISER_MANAGEMENT.viewAccess,
      testId: 'advertiser-tab',
      assist: 'advertisers',
    },
    {
      id: 6,
      label: 'Audiences',
      icon: <SendIcon width={16} height={16} />,
      link: ROUTES.AUDIENCE.BASE,
      testId: 'audience-tab',
      show: permission?.AUDIENCE_KEYS_VALUES.fullAccess || permission?.AUDIENCE_KEYS_VALUES.viewAccess,
      assist: 'audiences',
    },
    {
      id: 7,
      label: 'Reporting',
      icon: <FileTextIcon width={16} height={16} />,
      link: ROUTES.REPORT.BASE,
      show: !permission?.REPORT_GENERATION.noAccess,
      testId: 'reports',
      assist: 'reports',
    },
    {
      id: 8,
      label: 'Users',
      icon: <UsersIcon width={16} height={16} />,
      link: ROUTES.USERS.BASE,
      show: permission?.USER_MANAGEMENT.fullAccess || permission?.USER_MANAGEMENT.viewAccess,
      testId: 'user-tab',
      assist: 'users',
    },
    {
      id: 8.5,
      label: 'Yield Management',
      icon: <FileCheck width={16} height={16} />,
      link: ROUTES.YIELD.BASE,
      show: platformScope.onsite && enableYieldManagement && !permission?.YIELD.noAccess,
      subCategories: [
        {
          id: 1,
          label: 'Yield Groups & SSP',
          link: ROUTES.YIELD.GROUP,
          testId: 'yieldGroup',
          show: enableYieldManagement && !permission?.YIELD.noAccess,
        },
        {
          id: 2,
          label: 'SSP Integration',
          link: ROUTES.YIELD.SSP,
          testId: 'sspIntegration',
          show: enableYieldManagement && !permission?.YIELD.noAccess,
        },
      ],
      testId: 'yield-management',
      assist: 'yield-management',
    },

    {
      id: 10,
      label: 'Insights',
      icon: <ChartNetworkIcon width={16} height={16} />,
      link: ROUTES.INSIGHTS,
      show: isInsightsAvailable,
      testId: 'insights',
      assist: 'insights',
      subCategories: insightList.map(item => ({
        id: item.id ?? 0,
        label: item.label ?? '',
        link: item.link ?? '',
        testId: item.testId ?? '',
      })),
      mobileOnly: true,
    },
    {
      id: 98,
      label: 'Integrations',
      icon: <ChannelIntegrationIcon fill={carterColors['brand-600']} />,
      link: '/integrations',
      show: platformScope.offsite && isSocialIntegrationsAvailable && !permission?.OFFSITE_INTEGRATIONS.noAccess,
      testId: 'carter-integrations',
      assist: 'carter-integrations',
      position: 'bottom',
    },
    {
      id: 99,
      label: 'Account Settings',
      icon: <SettingsIcon width={16} height={16} />,
      link: ROUTES.ACCOUNT.BASE,
      show: isPublisher && (permission?.ACCOUNT_SETUP.fullAccess || permission?.ACCOUNT_SETUP.viewAccess),
      testId: 'account-settings',
      assist: 'campaigns',
      position: 'bottom',
    },
  ];

  return {
    getInsightList,
    MenuItems: isMobile ? MenuItems.filter(item => item.mobileOnly) : MenuItems,
  };
};

export const isActiveRoute = (router: NextRouter, link: string) => {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
  const fullLink = basePath + link;
  const currentPath = router.asPath;

  // Exact match
  if (currentPath === link || currentPath === fullLink) return true;

  // Nested route match (/link/...)
  if (currentPath.startsWith(link + '/') || currentPath.startsWith(fullLink + '/')) return true;

  // Query param match (/link?...)
  if (currentPath.startsWith(link + '?') || currentPath.startsWith(fullLink + '?')) return true;

  // Path segment match
  const currentSegments = currentPath.split('?')[0].split('/');
  const linkSegments = link.split('/');
  if (linkSegments.every((segment, i) => segment === currentSegments[i])) return true;

  return false;
};
