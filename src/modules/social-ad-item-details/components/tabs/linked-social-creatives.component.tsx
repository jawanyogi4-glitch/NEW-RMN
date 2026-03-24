import { useMemo, useRef, useState } from 'react';
import { UnifiedAdItem, UnifiedCreative } from 'types';
import useSWR, { KeyedMutator } from 'swr';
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
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import styles from '../../styles/ad-item-tabs/linked-social-ad-items.module.scss';
import { getLinkedSocialCreativeColumns } from '../../helper/linked-social-creatives.helper';
import SocialCreativeDetailsDrawer from '../../container/creative-details-drawer.container';

interface LinkedOffsiteCreativeInterface {
  campaignId?: string;
  adItem?: UnifiedAdItem;
  configData?: any;
  getAdItemDetails?: KeyedMutator<UnifiedAdItem>;
}

const LinkedSocialCreatives: React.FC<LinkedOffsiteCreativeInterface> = props => {
  const { campaignId, adItem, configData, getAdItemDetails } = props;
  const { hasFullAccess } = useSocialCampaignPermission();
  const { getQueriesForAPI, getFilterQuery } = useQueryHelper();
  const { handleCreativeEdit, onStatusClick, onSuspendClick } = useCreativeHelper();
  const creativeSocialService = useMemo(() => new UnifiedCreativeService(), []);
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);

  const selectedCreative = useRef<string>();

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
    adItem?.id
      ? {
          key: 'linkedSocialCreative',
          filters,
          campaignId,
          adItemId: adItem?.id,
          adAccountId: query.adAccountId as string,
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
            adItemId: adItem?.id as string,
            search,
            statuses: getSocialStatusFilter(filters.statusId),
          },
          sort: `${filters.sortType}${filters.sortBy}`,
        },
        { silent: true },
      );
    },
  );

  const onViewDetailsClick = (row: UnifiedCreative) => {
    selectedCreative.current = row.id as string;
    setIsDrawerVisible(true);
  };

  const handleDrawerClose = () => {
    selectedCreative.current = undefined;
    setIsDrawerVisible(false);
  };

  const handleRefreshAll = () => {
    getAllCreative();
    getAdItemDetails?.();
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
      initialValue: getFilterQuery('status'),
      operationKey: 'status',
      fallback: 'All',
    },
  ];

  return (
    <div className={styles.container}>
      {/* needed in future for card view */}
      {/* {activeTab === 'cards' ? (
        <LinkedSocialCreativeCardComponent
          cardData={data?.content ?? []}
          totalCount={Number(data?.totalCount)}
          pagination={{
            pageNo: Number(filters.pageNo),
            pageSize: Number(filters.pageSize),
            totalCount: Number(data?.totalCount),
            sort: [{ id: filters.sortBy ?? 'updatedAt', desc: filters.sortType === '-' }],
          }}
          onPaginationChange={(pageNo, pageSize, sort) => {
            updateRegularQuery(
              {
                pageNo,
                pageSize,
                sortBy: sort?.[0]?.id,
                sortType: sort?.[0]?.desc ? '-' : '+',
              },
              { resetPage: false },
            );
          }}
        /> */}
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
      <Drawer anchor="right" onClose={handleDrawerClose} open={isDrawerVisible}>
        <SocialCreativeDetailsDrawer
          creativeId={selectedCreative.current as string}
          adItemId={adItem?.id as string}
          handleCloseDrawer={handleDrawerClose}
        />
      </Drawer>
    </div>
  );
};

export default LinkedSocialCreatives;
