import { useMemo } from 'react';
import { ChannelCode, UnifiedAdItem, UnifiedCampaign } from 'types';
import useSWR, { KeyedMutator } from 'swr';
import { useQueryHelper } from '@/common/query-helper.hook';
import { SOCIAL_AD_ITEM_STATUS } from '@/common/picker-options';
import {
  getSocialStatusFilter,
  useSocialAdItemHelper,
} from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import DynamicTableLayout from '@/layouts/details-page-layout/dynamic-table-layout';
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import styles from '../../styles/linked-social-ad-items.module.scss';
import { getLinkedSocialAdItemColumns } from '../../helpers/linked-social-ad-items.helper';

interface LinkedSocialAdItemInterface {
  campaign?: UnifiedCampaign;
  configData?: any;
  getSocialCampaignDetails?: KeyedMutator<UnifiedCampaign>;
  filteringDSPChannelCode?: ChannelCode;
}

const LinkedSocialAdItems: React.FC<LinkedSocialAdItemInterface> = props => {
  const { campaign, configData, getSocialCampaignDetails, filteringDSPChannelCode } = props;
  const { hasFullAccess } = useSocialCampaignPermission();
  const { getQueriesForAPI, getFilterQuery } = useQueryHelper();
  const { handleSocialAdItemEdit, onSocialAdItemViewClick, onSuspendClick, onStatusClick } = useSocialAdItemHelper();
  const adItemSocialService = useMemo(() => new UnifiedAdItemService(), []);

  const { channels } = useSocialChannels();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'adTypeId' },
    { key: 'channelId' },
    { key: 'statusId' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'id' },
  ] as const);

  const {
    isLoading,
    isValidating,
    data,
    mutate: getAllAdItem,
  } = useSWR(
    {
      key: 'linkedAdItem',
      filters,
      campaignId: campaign?.id,
      filteringDSPChannelCode,
    },
    payload => {
      const { pageNo, pageSize, adTypeId: adType, statusId, search, sortType, sortBy, channelId } = payload.filters;
      return payload.campaignId
        ? adItemSocialService.getAdItems(
            {
              page: Number(pageNo),
              pageSize: Number(pageSize),
              sort: `${sortType}${sortBy}`,
              filters: {
                statuses: getSocialStatusFilter(statusId),
                search,
                adType,
                campaignId: payload.campaignId,
                channelCode: channelId || filteringDSPChannelCode,
              },
            },
            { silent: true },
          )
        : undefined;
    },
  );

  const handleRefreshAll = () => {
    getAllAdItem();
    getSocialCampaignDetails?.();
  };

  const columns = getLinkedSocialAdItemColumns({
    onEditClick: handleSocialAdItemEdit,
    onStatusClick: adItem => onStatusClick(adItem, handleRefreshAll),
    onSuspendClick: adItem => onSuspendClick(adItem, handleRefreshAll),
    onViewClick: onSocialAdItemViewClick,
    hasEditAccess: hasFullAccess,
    isEditable: true,
    filteringDSPChannelCode,
    dspChannels: campaign?.dspChannels,
  });

  const filtersOptions = [
    {
      mode: 'single',
      options: SOCIAL_AD_ITEM_STATUS,
      placeholder: 'Status',
      fallback: 'All',
      initialValue: getFilterQuery('status'),
      operationKey: 'status',
    },
    {
      mode: 'single',
      options:
        getUnifiedFieldsAndValues(configData, 'ad_type').map(item => ({
          label: item.label,
          value: typeof item.value === 'string' ? item.value.toUpperCase() : item.value,
        })) || [],
      placeholder: 'Ad Type',
      fallback: '',
      initialValue: getFilterQuery('adType'),
      operationKey: 'adType',
    },
    {
      mode: 'single',
      options:
        Array.from(new Set(channels.map(item => item.channelCode))).map(code => ({
          label: channels.find(c => c.channelCode === code)?.channelName || code,
          value: code,
        })) ?? [],
      placeholder: 'Channel',
      fallback: '',
      initialValue: getFilterQuery('channel'),
      operationKey: 'channel',
    },
  ];

  return (
    <div className={styles.container}>
      <DynamicTableLayout
        searchPlaceholder="Offsite Ad items"
        filtersOptions={filtersOptions}
        filters={filters}
        columns={columns}
        data={(data?.data?.getUnifiedAdItems?.content as UnifiedAdItem[]) ?? []}
        totalCount={Number(data?.data?.getUnifiedAdItems?.totalCount)}
        loading={isLoading || isValidating}
        tableFallback={{
          title: 'No Linked Ad Item',
          description: 'Add a new ad item for this campaign by using the button on the top right.',
        }}
      />
    </div>
  );
};

export default LinkedSocialAdItems;
