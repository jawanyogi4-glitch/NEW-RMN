import { StatusType } from 'types';
import { type TableFilterGroup, type TableFilterValue } from 'carter-dsl';
import {
  AD_TYPE_OPTIONS,
  GOAL_OPTIONS,
  STATUS_OPTIONS_WITH_LIVE,
  STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW,
} from '@/common/picker-options';
import { type FilterQueryValue, type FilterUpdate } from '@/common/query-helper.hook';
import { AdvertiserDropDownItem } from '@/types/advertiser';

// ─── Filter IDs ────────────────────────────────────────────────────────────

export const CAMPAIGN_STATUS_FILTER_ID = 'status';
export const CAMPAIGN_ADVERTISER_FILTER_ID = 'advertiser';
export const CAMPAIGN_AD_TYPE_FILTER_ID = 'adType';
export const CAMPAIGN_GOAL_TYPE_FILTER_ID = 'goalType';

// ─── Campaign List Filters ─────────────────────────────────────────────────

type GetCampaignFilterGroupsArgs = {
  isPublisher?: boolean;
  advertiserList: AdvertiserDropDownItem[];
  advertiserTotalCount: number;
  isLoadingAdvertiser: boolean;
  onAdvertiserSearch: (search: string) => void;
  onAdvertiserOpen: () => void;
  onAdvertiserLoadMore: () => void;
};

export const getCampaignFilterGroups = ({
  isPublisher,
  advertiserList,
  advertiserTotalCount,
  isLoadingAdvertiser,
  onAdvertiserSearch,
  onAdvertiserOpen,
  onAdvertiserLoadMore,
}: GetCampaignFilterGroupsArgs): TableFilterGroup[] => [
  {
    id: 'campaign-filters',
    filters: [
      {
        id: CAMPAIGN_STATUS_FILTER_ID,
        label: 'Status',
        selectionMode: 'single' as const,
        list: {
          options: STATUS_OPTIONS_WITH_LIVE.map(opt => ({ label: opt.label, value: opt.value })),
          search: { enabled: false },
        },
      },
      ...(isPublisher
        ? [
            {
              id: CAMPAIGN_ADVERTISER_FILTER_ID,
              label: 'Advertiser',
              selectionMode: 'single' as const,
              list: {
                options: advertiserList.map(opt => ({
                  label: opt.label,
                  value: String(opt.value),
                })),
                totalCount: advertiserTotalCount,
                loading: isLoadingAdvertiser,
                search: {
                  enabled: true,
                  placeholder: 'Search advertisers',
                  onSearch: onAdvertiserSearch,
                },
                onOpen: onAdvertiserOpen,
                onLoadMore: onAdvertiserLoadMore,
              },
            },
          ]
        : []),
    ],
  },
];

export const getCampaignFilterValue = ({
  getFilterQuery,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  const status = getFilterQuery('status');
  const statusValue = !Array.isArray(status) ? status?.value : undefined;
  if (statusValue) {
    value[CAMPAIGN_STATUS_FILTER_ID] = [statusValue];
  }

  const advertiser = getFilterQuery('advertiser');
  const advertiserValue = !Array.isArray(advertiser) ? advertiser?.value : undefined;
  if (advertiserValue) {
    value[CAMPAIGN_ADVERTISER_FILTER_ID] = [String(advertiserValue)];
  }

  return value;
};

export const getCampaignFilterUpdates = ({
  value,
  defaultStatus,
}: {
  value: TableFilterValue;
  defaultStatus?: string;
}): FilterUpdate[] => {
  const selectedStatus = value[CAMPAIGN_STATUS_FILTER_ID]?.[0];
  const selectedAdvertiser = value[CAMPAIGN_ADVERTISER_FILTER_ID]?.[0];

  return [
    {
      key: 'statusId',
      value: selectedStatus ? { label: '', value: selectedStatus } : { label: '', value: defaultStatus ?? StatusType.Active },
      queryStyle: 'short',
    },
    {
      key: 'advertiserId',
      value: selectedAdvertiser ? { label: '', value: selectedAdvertiser } : [],
      queryStyle: 'short',
    },
  ];
};

// ─── Archive Campaign Filters ──────────────────────────────────────────────

export const getArchiveCampaignFilterGroups = (): TableFilterGroup[] => [
  {
    id: 'archive-campaign-filters',
    filters: [
      {
        id: CAMPAIGN_STATUS_FILTER_ID,
        label: 'Status',
        selectionMode: 'single' as const,
        list: {
          options: [
            { label: 'Inactive', value: StatusType.Inactive },
            { label: 'Completed', value: StatusType.Completed },
          ],
          search: { enabled: false },
        },
      },
    ],
  },
];

export const getArchiveCampaignFilterValue = ({
  getFilterQuery,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  const status = getFilterQuery('status');
  const statusValue = !Array.isArray(status) ? status?.value : undefined;
  if (statusValue) {
    value[CAMPAIGN_STATUS_FILTER_ID] = [statusValue];
  }

  return value;
};

export const getArchiveCampaignFilterUpdates = ({ value }: { value: TableFilterValue }): FilterUpdate[] => {
  const selectedStatus = value[CAMPAIGN_STATUS_FILTER_ID]?.[0];
  return [
    {
      key: 'statusId',
      value: selectedStatus ? { label: '', value: selectedStatus } : [],
      queryStyle: 'short',
    },
  ];
};

// ─── Ad Item Filters ───────────────────────────────────────────────────────

type GetAdItemFilterGroupsArgs = {
  isPublisher?: boolean;
  advertiserList: AdvertiserDropDownItem[];
  advertiserTotalCount: number;
  isLoadingAdvertiser: boolean;
  onAdvertiserSearch: (search: string) => void;
  onAdvertiserOpen: () => void;
  onAdvertiserLoadMore: () => void;
};

export const getAdItemFilterGroups = ({
  isPublisher,
  advertiserList,
  advertiserTotalCount,
  isLoadingAdvertiser,
  onAdvertiserSearch,
  onAdvertiserOpen,
  onAdvertiserLoadMore,
}: GetAdItemFilterGroupsArgs): TableFilterGroup[] => [
  {
    id: 'ad-item-filters',
    filters: [
      {
        id: CAMPAIGN_STATUS_FILTER_ID,
        label: 'Status',
        selectionMode: 'single' as const,
        list: {
          options: STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW.map(opt => ({ label: opt.label, value: opt.value })),
          search: { enabled: false },
        },
      },
      {
        id: CAMPAIGN_AD_TYPE_FILTER_ID,
        label: 'Type',
        selectionMode: 'single' as const,
        list: {
          options: AD_TYPE_OPTIONS.map(opt => ({ label: opt.label, value: opt.value })),
          search: { enabled: false },
        },
      },
      {
        id: CAMPAIGN_GOAL_TYPE_FILTER_ID,
        label: 'Bidding Strategy',
        selectionMode: 'single' as const,
        list: {
          options: [GOAL_OPTIONS.CPC, GOAL_OPTIONS.CPM, GOAL_OPTIONS.FLAT_RATE].map(opt => ({
            label: opt.label,
            value: opt.value,
          })),
          search: { enabled: false },
        },
      },
      ...(isPublisher
        ? [
            {
              id: CAMPAIGN_ADVERTISER_FILTER_ID,
              label: 'Advertiser',
              selectionMode: 'single' as const,
              list: {
                options: advertiserList.map(opt => ({
                  label: opt.label,
                  value: String(opt.value),
                })),
                totalCount: advertiserTotalCount,
                loading: isLoadingAdvertiser,
                search: {
                  enabled: true,
                  placeholder: 'Search advertisers',
                  onSearch: onAdvertiserSearch,
                },
                onOpen: onAdvertiserOpen,
                onLoadMore: onAdvertiserLoadMore,
              },
            },
          ]
        : []),
    ],
  },
];

export const getAdItemFilterValue = ({
  getFilterQuery,
}: {
  getFilterQuery: (key: string) => FilterQueryValue;
}): TableFilterValue => {
  const value: TableFilterValue = {};

  const status = getFilterQuery('status');
  const statusValue = !Array.isArray(status) ? status?.value : undefined;
  if (statusValue) {
    value[CAMPAIGN_STATUS_FILTER_ID] = [statusValue];
  }

  const adType = getFilterQuery('adType');
  const adTypeValue = !Array.isArray(adType) ? adType?.value : undefined;
  if (adTypeValue) {
    value[CAMPAIGN_AD_TYPE_FILTER_ID] = [adTypeValue];
  }

  const goalType = getFilterQuery('goalType');
  const goalTypeValue = !Array.isArray(goalType) ? goalType?.value : undefined;
  if (goalTypeValue) {
    value[CAMPAIGN_GOAL_TYPE_FILTER_ID] = [goalTypeValue];
  }

  const advertiser = getFilterQuery('advertiser');
  const advertiserValue = !Array.isArray(advertiser) ? advertiser?.value : undefined;
  if (advertiserValue) {
    value[CAMPAIGN_ADVERTISER_FILTER_ID] = [String(advertiserValue)];
  }

  return value;
};

export const getAdItemFilterUpdates = ({
  value,
  defaultStatus,
}: {
  value: TableFilterValue;
  defaultStatus?: string;
}): FilterUpdate[] => {
  const selectedStatus = value[CAMPAIGN_STATUS_FILTER_ID]?.[0];
  const selectedAdType = value[CAMPAIGN_AD_TYPE_FILTER_ID]?.[0];
  const selectedGoalType = value[CAMPAIGN_GOAL_TYPE_FILTER_ID]?.[0];
  const selectedAdvertiser = value[CAMPAIGN_ADVERTISER_FILTER_ID]?.[0];

  return [
    {
      key: 'statusId',
      value: selectedStatus ? { label: '', value: selectedStatus } : { label: '', value: defaultStatus ?? StatusType.Active },
      queryStyle: 'short',
    },
    {
      key: 'adTypeId',
      value: selectedAdType ? { label: '', value: selectedAdType } : [],
      queryStyle: 'short',
    },
    {
      key: 'goalTypeId',
      value: selectedGoalType ? { label: '', value: selectedGoalType } : [],
      queryStyle: 'short',
    },
    {
      key: 'advertiserId',
      value: selectedAdvertiser ? { label: '', value: selectedAdvertiser } : [],
      queryStyle: 'short',
    },
  ];
};
