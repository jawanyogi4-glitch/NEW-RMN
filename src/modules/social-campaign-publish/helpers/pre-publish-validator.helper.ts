import { StatusType } from 'types';
import { PrePublishCheck } from './media-plan-types';

const calculateCampaignDays = (campaign: any): number => {
  if (campaign.startDate && campaign.endDate) {
    const startDate = new Date(campaign.startDate);
    const endDate = new Date(campaign.endDate);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  return 0;
};

const validateCampaignBudgets = (campaigns: any[]): PrePublishCheck => {
  const campaignsWithoutBudget = campaigns.filter(c => !c.totalBudget || c.totalBudget <= 0);

  // Check for Snapchat campaigns with insufficient budget
  const snapchatCampaignsWithLowBudget = campaigns.filter(c => {
    if (c.dspCode === 'SNAPCHAT' && c.totalBudget && c.totalBudget > 0) {
      const flightDays = calculateCampaignDays(c);
      const minRequiredBudget = flightDays * 5;
      return flightDays > 0 && c.totalBudget < minRequiredBudget;
    }
    return false;
  });

  if (campaignsWithoutBudget.length === 0 && snapchatCampaignsWithLowBudget.length === 0) {
    return {
      id: 'budget-validation',
      title: 'Campaign Budgets',
      description: 'All campaigns have valid budget allocations',
      status: 'passed',
    };
  }

  if (snapchatCampaignsWithLowBudget.length > 0 && campaignsWithoutBudget.length === 0) {
    return {
      id: 'budget-validation',
      title: 'Campaign Budgets',
      description: `${snapchatCampaignsWithLowBudget.length} Snapchat campaign(s) have budget below the minimum requirement ($5 × number of flight days)`,
      status: 'warning',
    };
  }

  if (campaignsWithoutBudget.length > 0) {
    return {
      id: 'budget-validation',
      title: 'Campaign Budgets',
      description: `${campaignsWithoutBudget.length} campaign(s) missing budget allocation`,
      status: 'error',
    };
  }

  return {
    id: 'budget-validation',
    title: 'Campaign Budgets',
    description: 'Budget validation check completed',
    status: 'passed',
  };
};

const adItemHasTargeting = (a: any): boolean => {
  if ((a?.geoLocation || []).length > 0) return true;
  if (a?.minAge != null || a?.maxAge != null) return true;
  if ((a?.gender || []).length > 0) return true;
  if ((a?.placement || []).length > 0) return true;
  const translations = (a?.dspTranslations || []) as { type?: string }[];
  return translations.some(tr => tr.type === 'TARGETING');
};

const validateCampaignTargeting = (campaigns: any[]): PrePublishCheck => {
  const campaignsWithoutTargeting = campaigns.filter(c => {
    const adItems = c?.adItems || [];
    return !adItems.some((a: any) => adItemHasTargeting(a));
  });

  if (campaignsWithoutTargeting.length === 0) {
    return {
      id: 'targeting-validation',
      title: 'Campaign Targeting',
      description: 'All campaigns have targeting configured',
      status: 'passed',
    };
  }

  if (campaignsWithoutTargeting.length <= campaigns.length / 2) {
    return {
      id: 'targeting-validation',
      title: 'Campaign Targeting',
      description: `${campaignsWithoutTargeting.length} campaign(s) have incomplete targeting`,
      status: 'warning',
    };
  }

  return {
    id: 'targeting-validation',
    title: 'Campaign Targeting',
    description: `${campaignsWithoutTargeting.length} campaign(s) have incomplete targeting`,
    status: 'error',
  };
};

const validateCampaignCreatives = (campaigns: any[]): PrePublishCheck => {
  const campaignsWithoutCreatives = campaigns.filter(c => {
    const adItems = c?.adItems || [];
    return !adItems.some((a: any) => (a?.creatives || []).length > 0);
  });

  if (campaignsWithoutCreatives.length === 0) {
    return {
      id: 'creatives-validation',
      title: 'Campaign Creatives',
      description: 'All campaigns have creatives assigned',
      status: 'passed',
    };
  }

  return {
    id: 'creatives-validation',
    title: 'Campaign Creatives',
    description: `${campaignsWithoutCreatives.length} campaign(s) missing creatives`,
    status: 'error',
  };
};

const validateCampaignDates = (campaigns: any[]): PrePublishCheck => {
  const now = new Date();
  const campaignDateRangeValid = (c: any): boolean => {
    // Completed campaigns are done running — their dates are historical, so skip date validation entirely.
    if (![StatusType.Completed, 'accepted'].includes(c?.status as string)) return true;

    if (c.startDate && c.endDate) {
      const startDate = new Date(c.startDate);
      const endDate = new Date(c.endDate);
      return endDate > startDate && endDate >= now;
    }
    const adItems = c?.adItems || [];
    return adItems.some((a: any) => {
      if (!a.startDate || !a.endDate) return false;
      const startDate = new Date(a.startDate);
      const endDate = new Date(a.endDate);
      return endDate > startDate && endDate >= now;
    });
  };

  const campaignsWithInvalidDates = campaigns.filter(c => !campaignDateRangeValid(c));

  if (campaignsWithInvalidDates.length === 0) {
    return {
      id: 'dates-validation',
      title: 'Campaign Dates',
      description: 'All campaigns have valid date ranges',
      status: 'passed',
    };
  }

  return {
    id: 'dates-validation',
    title: 'Campaign Dates',
    description: `${campaignsWithInvalidDates.length} campaign(s) have invalid date ranges`,
    status: 'error',
  };
};

const adItemHasBidBudget = (a: any): boolean => {
  if (a?.bidStrategy) return true;
  const translations = (a?.dspTranslations || []) as { type?: string; value?: unknown }[];
  return translations.some(
    tr => tr.type === 'BID_AND_BUDGET' && tr.value !== undefined && tr.value !== null && tr.value !== '',
  );
};

const validateBidStrategies = (campaigns: any[]): PrePublishCheck => {
  const campaignsWithoutBidStrategy = campaigns.filter(c => {
    const adItems = c?.adItems || [];
    return !adItems.some((a: any) => adItemHasBidBudget(a));
  });

  if (campaignsWithoutBidStrategy.length === 0) {
    return {
      id: 'bid-strategy-validation',
      title: 'Bid Strategies',
      description: 'All campaigns have bid strategies configured',
      status: 'passed',
    };
  }

  if (campaignsWithoutBidStrategy.length <= campaigns.length / 3) {
    return {
      id: 'bid-strategy-validation',
      title: 'Bid Strategies',
      description: `${campaignsWithoutBidStrategy.length} campaign(s) have incomplete bid settings`,
      status: 'warning',
    };
  }

  return {
    id: 'bid-strategy-validation',
    title: 'Bid Strategies',
    description: `${campaignsWithoutBidStrategy.length} campaign(s) have incomplete bid settings`,
    status: 'error',
  };
};

export const calculateReadyScore = (checks: PrePublishCheck[]): number => {
  if (checks.length === 0) return 0;

  const weights: Record<PrePublishCheck['status'], number> = {
    passed: 1,
    warning: 0.5,
    error: 0,
  };

  const totalScore = checks.reduce((sum, check) => sum + weights[check.status], 0);

  return Math.round((totalScore / checks.length) * 100);
};

export const generatePrePublishChecks = (mediaPlanData: any): PrePublishCheck[] => {
  const campaigns = mediaPlanData?.campaigns || [];

  if (campaigns.length === 0) {
    return [
      {
        id: 'no-campaigns',
        title: 'No Campaigns',
        description: 'No campaigns found in this media plan',
        status: 'error',
      },
    ];
  }

  return [
    validateCampaignBudgets(campaigns),
    validateCampaignTargeting(campaigns),
    validateCampaignCreatives(campaigns),
    validateCampaignDates(campaigns),
    validateBidStrategies(campaigns),
  ];
};
