import { useMemo, useRef, useState } from 'react';
import { ChannelCode, UnifiedCreative } from 'types';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { useQueryHelper } from '@/common/query-helper.hook';
import {
  getSocialStatusFilter,
  useCreativeHelper,
} from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import { Drawer } from '@/lib/material-ui';
import { SOCIAL_CREATIVE_STATUS } from '@/common/picker-options';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import DynamicTableLayout from '@/layouts/details-page-layout/dynamic-table-layout';
import SocialCreativeDetailsDrawer from '@/modules/social-ad-item-details/container/creative-details-drawer.container';
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import styles from '../../styles/linked-social-ad-items.module.scss';
import { getLinkedSocialCreativeColumns } from '../../helpers/linked-social-creatives.helper';

interface LinkedOffsiteCreativeInterface {
  campaignId?: string;
  configData?: any;
  filteringDSPChannelCode?: ChannelCode;
}

const LinkedCampaignSocialCreatives: React.FC<LinkedOffsiteCreativeInterface> = props => {
  const { campaignId, configData, filteringDSPChannelCode } = props;
  const { hasFullAccess } = useSocialCampaignPermission();
  const { getQueriesForAPI, getFilterQuery } = useQueryHelper();
  const { handleCreativeEdit, onStatusClick, onSuspendClick } = useCreativeHelper();
  const creativeSocialService = useMemo(() => new UnifiedCreativeService(), []);
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);

  const selectedCreative = useRef<UnifiedCreative>();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'adTypeId' },
    { key: 'statusId' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'id' },
  ] as const);

  const { query } = useRouter();
  const {
    isLoading,
    isValidating,
    data,
    mutate: getAllCreative,
  } = useSWR(
    campaignId
      ? {
          key: 'linkedSocialCreative',
          filters,
          campaignId,
          adAccountId: query.adAccountId as string,
          filteringDSPChannelCode,
        }
      : null,
    payload => {
      const { search, adTypeId: adType } = payload.filters;

      return creativeSocialService.getAllUnifiedCreatives(
        {
          page: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          filters: {
            adType,
            campaignId: campaignId as string,
            search,
            statuses: getSocialStatusFilter(filters.statusId),
            channelCodes: filteringDSPChannelCode ? [filteringDSPChannelCode] : undefined,
          },
          sort: `${filters.sortType}${filters.sortBy}`,
        },
        { silent: true },
      );
    },
  );

  const onViewDetailsClick = (row: UnifiedCreative) => {
    selectedCreative.current = row;
    setIsDrawerVisible(true);
  };

  const handleDrawerClose = () => {
    selectedCreative.current = undefined;
    setIsDrawerVisible(false);
  };

  const handleRefreshAll = () => {
    getAllCreative();
  };

  const columns = getLinkedSocialCreativeColumns({
    onEditClick: handleCreativeEdit,
    onSuspendClick: creative => onSuspendClick(creative, handleRefreshAll),
    onStatusClick: creative => onStatusClick(creative, handleRefreshAll),
    onViewDetailsClick,
    hasEditAccess: hasFullAccess,
  });

  const filtersOptions = [
    {
      mode: 'single',
      options:
        getUnifiedFieldsAndValues(configData, 'ad_type').map(item => ({
          label: item.label,
          value: typeof item.value === 'string' ? item.value.toUpperCase() : item.value,
        })) || [],
      placeholder: 'Ad Types',
      fallback: 'All Ad Types',
      initialValue: getFilterQuery('adType'),
      operationKey: 'adType',
    },
    {
      mode: 'single',
      options: SOCIAL_CREATIVE_STATUS,
      placeholder: 'Status',
      fallback: 'All',
      initialValue: getFilterQuery('status'),
      operationKey: 'status',
    },
  ];

  return (
    <div className={styles.container}>
      <DynamicTableLayout
        searchPlaceholder="Offsite Creatives"
        filtersOptions={filtersOptions}
        filters={filters}
        columns={columns}
        data={(data?.content as UnifiedCreative[]) ?? []}
        totalCount={Number(data?.totalCount)}
        loading={isLoading || isValidating}
        tableFallback={{
          title: 'No Linked Creative',
          description: 'Add a new creative by using the button on the top right.',
        }}
      />
      <Drawer
        anchor="right"
        onClose={handleDrawerClose}
        open={isDrawerVisible}
        sx={{
          '& .MuiDrawer-paper': {
            borderRadius: 2,
            mx: 2,
            mt: 2,
            mb: 2,
            maxHeight: 'calc(100vh - 64px)',
            boxSizing: 'border-box',
          },
        }}
      >
        <SocialCreativeDetailsDrawer
          creativeId={selectedCreative.current?.id as string}
          adItemId={selectedCreative.current?.adItemId as string}
          handleCloseDrawer={handleDrawerClose}
        />
      </Drawer>
    </div>
  );
};

export default LinkedCampaignSocialCreatives;
