import { useCallback, useEffect, useMemo, useState } from 'react';
import { shallowEqual, useSelector } from 'react-redux';
import { isObject, isBoolean } from 'lodash';
import { Maybe } from 'types';
import { NextRouter, useRouter } from 'next/router';
import type { SidebarItem, SidebarSection, SidebarSubItem } from 'carter-dsl';
import { useMediaQuery } from '@/lib/material-ui';
import {
  ChartColumnStackedIcon,
  FileChartLineIcon,
  GoalIcon,
  LayoutDashboardIcon,
  LayersIcon,
  MegaphoneIcon,
  SettingsIcon,
  SlidersVerticalIcon,
  StoreIcon,
  UnplugIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
} from '@/lib/icons';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import { ICommonState, IRootState } from '@/redux/reducers';
import LookerInsightService from '@/services/looker-insights/looker-insights.service';
import ROUTES from '@/common/routes';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';

const useMobileMediaQuery = () => useMediaQuery(`(min-width: 320px) and (max-width: 767px)`);

const navigateToLink = (router: NextRouter, link: string) => {
  if (link === ROUTES.SOCIAL_CAMPAIGNS.BASE) {
    router.replace({ pathname: ROUTES.SOCIAL_CAMPAIGNS.BASE, query: {} });
  } else {
    router.push(link);
  }
};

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

export const useSidebarSections = () => {
  const router = useRouter();
  const { hasViewAccess, hasFullAccess } = useCampaignPermission();
  const { permission, isPublisher } = useUser();
  const isMobile = useMobileMediaQuery();
  const {
    enableYieldManagement,
    enableSocialCampaign,
    enableAudiex,
    enableOffsiteWallet,
    enableMediaPlansEmbedding,
    enableUmm,
    enableWalletInvoices,
  } = useFeatureFlag();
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

  const isItemVisible = useCallback(
    (show: boolean, mobileOnly?: boolean) => show && (!isMobile || mobileOnly),
    [isMobile],
  );

  const sections = useMemo((): SidebarSection[] => {
    const result: SidebarSection[] = [];

    const overviewItems: Array<SidebarItem> = [];
    if (isItemVisible(true, true)) {
      overviewItems.push({
        id: 'dashboard',
        testId: 'dashboard',
        label: 'Dashboard',
        icon: <LayoutDashboardIcon />,
        onClick: () => navigateToLink(router, ROUTES.DASHBOARD),
      });
    }
    if (overviewItems.length > 0) {
      result.push({ id: 'overview', label: 'Overview', items: overviewItems });
    }

    const campaignsItems: Array<SidebarItem> = [];
    const showCampaigns = hasOnsiteCampaignAccess || hasSocialCampaignAccess;
    if (isItemVisible(showCampaigns)) {
      const campaignLink = hasOnsiteCampaignAccess ? ROUTES.CAMPAIGN.BASE : ROUTES.SOCIAL_CAMPAIGNS.BASE;
      const subItems: Array<SidebarSubItem> = [];

      if (hasOnsiteCampaignAccess) {
        subItems.push({
          id: 'campaigns:onsite',
          testId: 'campaigns-submenu-item',
          label: 'On-Site Campaigns',
          onClick: () => navigateToLink(router, ROUTES.CAMPAIGN.BASE),
        });
      }
      if (hasSocialCampaignAccess) {
        subItems.push({
          id: 'campaigns:offsite',
          testId: 'social-campaigns',
          label: 'Unified Campaigns',
          onClick: () => navigateToLink(router, ROUTES.SOCIAL_CAMPAIGNS.BASE),
        });
      }
      if (hasCreativesSectionAccess) {
        subItems.push({
          id: 'campaigns:creatives',
          testId: 'creative-adcampaigns-section',
          label: 'Creatives',
          onClick: () => navigateToLink(router, ROUTES.CREATIVE.BASE),
        });
      }

      if (isItemVisible(enableMediaPlansEmbedding)) {
        subItems.push({
          id: 'campaigns:media-plans',
          label: 'Media Plans',
          testId: 'media-plans-submenu-item',
          onClick: () => navigateToLink(router, ROUTES.CAMPAIGN.MEDIA_PLANS),
        });
      }

      campaignsItems.push({
        id: 'campaigns',
        testId: 'campaign-menu-item',
        label: 'Ad Campaigns',
        icon: <MegaphoneIcon />,
        onClick: () => navigateToLink(router, campaignLink),
        subItems: subItems.length > 0 ? subItems : undefined,
      });
    }
    if (
      isItemVisible(Boolean(permission?.AUDIENCE_KEYS_VALUES.fullAccess || permission?.AUDIENCE_KEYS_VALUES.viewAccess))
    ) {
      campaignsItems.push({
        id: 'audiences',
        testId: 'audience-tab',
        label: 'Audiences',
        icon: <UsersIcon />,
        onClick: () => navigateToLink(router, ROUTES.AUDIENCE.BASE),
      });
    }
    if (isItemVisible(enableAudiex)) {
      campaignsItems.push({
        id: 'audiex',
        testId: 'audiex-tab',
        label: 'Activation',
        icon: <GoalIcon />,
        onClick: () => navigateToLink(router, ROUTES.AUDIEX),
      });
    }
    if (campaignsItems.length > 0) {
      result.push({ id: 'campaigns', label: 'Campaigns', items: campaignsItems });
    }

    const measurementItems: Array<SidebarItem> = [];
    if (isItemVisible(Boolean(!permission?.REPORT_GENERATION.noAccess))) {
      measurementItems.push({
        id: 'reports',
        testId: 'reports',
        label: 'Reporting',
        icon: <FileChartLineIcon />,
        onClick: () => navigateToLink(router, ROUTES.REPORT.BASE),
      });
    }
    if (isItemVisible(Boolean(isInsightsAvailable), true)) {
      const insightSubItems: Array<SidebarSubItem> = insightList.map(insight => ({
        id: `insights:${insight.id}`,
        testId: insight.testId ?? '',
        label: insight.label ?? '',
        onClick: () => router.push(`${ROUTES.INSIGHTS}/${insight.id}`),
      }));

      measurementItems.push({
        id: 'insights',
        testId: 'insights',
        label: 'Insights',
        icon: <ChartColumnStackedIcon />,
        onClick: () => {
          const firstInsightId = insightList[0]?.id;
          if (firstInsightId) {
            router.push(`${ROUTES.INSIGHTS}/${firstInsightId}`);
          }
        },
        subItems: insightSubItems.length > 0 ? insightSubItems : undefined,
      });
    }
    if (isItemVisible(enableUmm)) {
      const ummTab = (tab: string, label: string): SidebarSubItem => ({
        id: `umm:${tab}`,
        testId: `umm-${tab}`,
        label,
        onClick: () => navigateToLink(router, `${ROUTES.UMM}?tab=${tab}`),
      });
      // Screens live in the embedded UMM app; ?tab drives it (option A).
      // Groups are collapsible SidebarItems (carter-dsl sub-items can't nest a 3rd level).
      measurementItems.push({
        id: 'umm-pixel',
        testId: 'umm-grp-pixel',
        label: 'Pixel & Events',
        icon: <LayersIcon width={16} height={16} />,
        subItems: [
          ummTab('pixel-setup', 'Pixel Setup'),
          ummTab('identity', 'Identity Resolution'),
          ummTab('integrations', 'In-Store POS'),
        ],
      });
      measurementItems.push({
        id: 'umm-attr',
        testId: 'umm-grp-attr',
        label: 'Attribution',
        icon: <ChartColumnStackedIcon width={16} height={16} />,
        subItems: [
          ummTab('attribution', 'Multi-Touch Attribution'),
          ummTab('reach', 'Reach, LTV & Value'),
          ummTab('journey', 'Customer Journey'),
        ],
      });
    }
    if (measurementItems.length > 0) {
      result.push({ id: 'measurement', label: 'Measurement', items: measurementItems });
    }

    const supplyItems: Array<SidebarItem> = [];
    if (
      isItemVisible(
        Boolean(
          platformScope.onsite &&
            (permission?.AD_INVENTORY_PLACEMENTS.fullAccess || permission?.AD_INVENTORY_PLACEMENTS.viewAccess),
        ),
      )
    ) {
      supplyItems.push({
        id: 'inventory',
        testId: 'inventory-section',
        label: 'Inventory',
        icon: <LayersIcon />,
        onClick: () => navigateToLink(router, ROUTES.INVENTORY.BASE),
      });
    }
    if (isItemVisible(platformScope.onsite && enableYieldManagement && !permission?.YIELD.noAccess)) {
      const yieldSubItems: Array<SidebarSubItem> = [
        {
          id: 'yield-management:groups',
          testId: 'yieldGroup',
          label: 'Yield Groups & SSP',
          onClick: () => navigateToLink(router, ROUTES.YIELD.GROUP),
        },
        {
          id: 'yield-management:ssp',
          testId: 'sspIntegration',
          label: 'SSP Integration',
          onClick: () => navigateToLink(router, ROUTES.YIELD.SSP),
        },
      ];

      supplyItems.push({
        id: 'yield-management',
        testId: 'yield-management',
        label: 'Yield Management',
        icon: <SlidersVerticalIcon />,
        onClick: () => navigateToLink(router, ROUTES.YIELD.BASE),
        subItems: yieldSubItems,
      });
    }
    if (supplyItems.length > 0) {
      result.push({ id: 'supply-monetisation', label: 'Supply & monetisation', items: supplyItems });
    }

    const accountsItems: Array<SidebarItem> = [];
    if (
      isItemVisible(
        Boolean(permission?.ADVERTISER_MANAGEMENT.fullAccess || permission?.ADVERTISER_MANAGEMENT.viewAccess),
      )
    ) {
      accountsItems.push({
        id: 'advertisers',
        testId: 'advertiser-tab',
        label: 'Advertisers',
        icon: <StoreIcon />,
        onClick: () => navigateToLink(router, ROUTES.ADVERTISERS.BASE),
      });
    }
    if (
      isItemVisible(
        Boolean(
          !permission?.WALLET.noAccess && (platformScope.onsite || (platformScope.offsite && enableOffsiteWallet)),
        ),
      )
    ) {
      const canViewWalletInvoices = Boolean(permission?.WALLET.fullAccess || permission?.WALLET.manageWallet);
      const walletSubItems: Array<SidebarSubItem> = [
        {
          id: 'wallet:container',
          testId: 'wallet-container',
          label: 'Wallet',
          onClick: () => navigateToLink(router, ROUTES.WALLET.BASE),
        },
      ];
      if (canViewWalletInvoices && enableWalletInvoices) {
        walletSubItems.push({
          id: 'wallet:invoices',
          testId: 'wallet-invoices',
          label: 'Invoices',
          onClick: () => navigateToLink(router, ROUTES.WALLET.INVOICES),
        });
      }

      accountsItems.push({
        id: 'wallet',
        testId: 'wallet',
        label: 'Wallet',
        icon: <WalletIcon />,
        onClick: () => navigateToLink(router, ROUTES.WALLET.BASE),
        subItems: walletSubItems.length > 0 ? walletSubItems : undefined,
      });
    }
    if (isItemVisible(Boolean(permission?.USER_MANAGEMENT.fullAccess || permission?.USER_MANAGEMENT.viewAccess))) {
      accountsItems.push({
        id: 'users',
        testId: 'user-tab',
        label: 'Users',
        icon: <UserIcon />,
        onClick: () => navigateToLink(router, ROUTES.USERS.BASE),
      });
    }
    if (accountsItems.length > 0) {
      result.push({ id: 'accounts', label: 'Accounts', items: accountsItems });
    }

    const systemItems: Array<SidebarItem> = [];
    if (
      isItemVisible(
        Boolean(platformScope.offsite && isSocialIntegrationsAvailable && !permission?.OFFSITE_INTEGRATIONS.noAccess),
      )
    ) {
      systemItems.push({
        id: 'integrations',
        testId: 'carter-integrations',
        label: 'Integrations',
        icon: <UnplugIcon />,
        onClick: () => navigateToLink(router, ROUTES.OFFSITE_INTEGRATIONS),
      });
    }
    if (
      isItemVisible(
        Boolean(
          isPublisher &&
            (permission?.ACCOUNT_SETUP.fullAccess ||
              permission?.ACCOUNT_SETUP.viewAccess ||
              permission?.OFFSITE_FEE?.fullAccess ||
              permission?.OFFSITE_FEE?.viewAccess),
        ),
      )
    ) {
      const hasAccountSetupAccess = permission?.ACCOUNT_SETUP.fullAccess || permission?.ACCOUNT_SETUP.viewAccess;
      const hasOffsiteFeeAccess = permission?.OFFSITE_FEE?.fullAccess || permission?.OFFSITE_FEE?.viewAccess;
      const settingsLink =
        platformScope.onsite && hasAccountSetupAccess
          ? ROUTES.ACCOUNT.GLOBAL_SETTINGS
          : hasOffsiteFeeAccess
          ? ROUTES.ACCOUNT.OFFSITE_FEES
          : hasAccountSetupAccess
          ? ROUTES.ACCOUNT.BRANDING
          : ROUTES.ACCOUNT.GLOBAL_SETTINGS;
      const settingsItems: Array<SidebarItem> = [];
      if (platformScope.onsite && hasAccountSetupAccess) {
        settingsItems.push({
          id: 'settings:global',
          testId: 'global-settings',
          label: 'Global Settings',
          onClick: () => navigateToLink(router, ROUTES.ACCOUNT.GLOBAL_SETTINGS),
        });
      }

      if (hasAccountSetupAccess) {
        settingsItems.push({
          id: 'settings:branding',
          testId: 'branding-settings',
          label: 'Branding',
          onClick: () => navigateToLink(router, ROUTES.ACCOUNT.BRANDING),
        });
      }

      if (platformScope.onsite && hasAccountSetupAccess) {
        settingsItems.push({
          id: 'settings:page-category',
          testId: 'page-category-settings',
          label: 'Platform Settings',
          onClick: () => navigateToLink(router, ROUTES.ACCOUNT.PAGE_TYPE_ACL),
        });
      }

      if (platformScope.offsite && enableOffsiteWallet && hasOffsiteFeeAccess) {
        settingsItems.push({
          id: 'settings:offsite-fees',
          testId: 'offsite-fees-settings',
          label: 'Fees & Billing',
          onClick: () => navigateToLink(router, ROUTES.ACCOUNT.OFFSITE_FEES),
        });
      }
      if (settingsItems.length > 0) {
        systemItems.push({
          id: 'settings',
          testId: 'account-settings',
          label: 'Settings',
          icon: <SettingsIcon />,
          subItems: settingsItems,
          onClick: () => navigateToLink(router, settingsLink),
        });
      }
    }
    if (systemItems.length > 0) {
      result.push({ id: 'system', label: 'System', items: systemItems });
    }

    return result;
  }, [
    router,
    isItemVisible,
    hasOnsiteCampaignAccess,
    hasSocialCampaignAccess,
    hasCreativesSectionAccess,
    permission,
    enableAudiex,
    isInsightsAvailable,
    insightList,
    platformScope,
    enableYieldManagement,
    enableOffsiteWallet,
    isPublisher,
    isSocialIntegrationsAvailable,
  ]);

  const activeId = useMemo((): string | undefined => {
    for (const insight of insightList) {
      if (router.asPath === `/insights/${insight.id}`) {
        return `insights:${insight.id}`;
      }
    }

    const ummActiveTab = isActiveRoute(router, ROUTES.UMM)
      ? new URLSearchParams(router.asPath.split('?')[1] || '').get('tab') || 'pixel-setup'
      : null;

    for (const section of sections) {
      for (const item of section.items) {
        for (const subItem of item.subItems ?? []) {
          if (subItem.id.startsWith('insights:')) continue;
          if (ummActiveTab && subItem.id === `umm:${ummActiveTab}`) return subItem.id;

          if (subItem.id === 'campaigns:onsite' && isActiveRoute(router, ROUTES.CAMPAIGN.BASE)) return subItem.id;
          if (subItem.id === 'campaigns:offsite' && isActiveRoute(router, ROUTES.SOCIAL_CAMPAIGNS.BASE))
            return subItem.id;
          if (subItem.id === 'campaigns:creatives' && isActiveRoute(router, ROUTES.CREATIVE.BASE)) return subItem.id;
          if (subItem.id === 'yield-management:groups' && isActiveRoute(router, ROUTES.YIELD.GROUP)) return subItem.id;
          if (subItem.id === 'yield-management:ssp' && isActiveRoute(router, ROUTES.YIELD.SSP)) return subItem.id;
          if (subItem.id === 'settings:global' && isActiveRoute(router, ROUTES.ACCOUNT.GLOBAL_SETTINGS))
            return subItem.id;
          if (subItem.id === 'settings:branding' && isActiveRoute(router, ROUTES.ACCOUNT.BRANDING)) return subItem.id;
          if (subItem.id === 'settings:page-category' && isActiveRoute(router, ROUTES.ACCOUNT.PAGE_TYPE_ACL))
            return subItem.id;
          if (subItem.id === 'settings:offsite-fees' && isActiveRoute(router, ROUTES.ACCOUNT.OFFSITE_FEES))
            return subItem.id;
          if (subItem.id === 'wallet:invoices' && isActiveRoute(router, ROUTES.WALLET.INVOICES)) return subItem.id;
          if (
            subItem.id === 'wallet:container' &&
            isActiveRoute(router, ROUTES.WALLET.BASE) &&
            !isActiveRoute(router, ROUTES.WALLET.INVOICES)
          )
            return subItem.id;
        }

        if (item.id === 'dashboard' && isActiveRoute(router, ROUTES.DASHBOARD)) return item.id;
        if (item.id === 'campaigns') {
          const campaignLink = hasOnsiteCampaignAccess ? ROUTES.CAMPAIGN.BASE : ROUTES.SOCIAL_CAMPAIGNS.BASE;
          if (isActiveRoute(router, campaignLink)) return item.id;
        }
        if (item.id === 'wallet' && isActiveRoute(router, ROUTES.WALLET.BASE)) return item.id;
        if (item.id === 'inventory' && isActiveRoute(router, ROUTES.INVENTORY.BASE)) return item.id;
        if (item.id === 'advertisers' && isActiveRoute(router, ROUTES.ADVERTISERS.BASE)) return item.id;
        if (item.id === 'audiences' && isActiveRoute(router, ROUTES.AUDIENCE.BASE)) return item.id;
        if (item.id === 'reports' && isActiveRoute(router, ROUTES.REPORT.BASE)) return item.id;
        if (item.id === 'users' && isActiveRoute(router, ROUTES.USERS.BASE)) return item.id;
        if (item.id === 'yield-management' && isActiveRoute(router, ROUTES.YIELD.BASE)) return item.id;
        if (item.id === 'audiex' && isActiveRoute(router, ROUTES.AUDIEX)) return item.id;
        if (item.id === 'integrations' && isActiveRoute(router, '/integrations')) return item.id;
        if (item.id === 'settings' && isActiveRoute(router, ROUTES.ACCOUNT.BASE)) return item.id;
      }
    }

    return undefined;
  }, [sections, router.asPath, insightList, hasOnsiteCampaignAccess]);

  return {
    sections,
    activeId,
    getInsightList,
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
