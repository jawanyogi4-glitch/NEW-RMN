import { ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import { ChannelCode, UnifiedAdItem, UnifiedCampaign } from 'types';
import useSWR, { KeyedMutator } from 'swr';
import { useRouter } from 'next/router';
import { useQueryHelper } from '@/common/query-helper.hook';
import { SOCIAL_AD_ITEM_STATUS } from '@/common/picker-options';
import useDataTableVisibilityHelper, { getSortBy } from '@/common/data-table.helper';
import { createFilterManager } from '@/common/helpers/filter-helper';
import {
  getSocialStatusFilter,
  useSocialAdItemHelper,
} from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import { getLinkedSocialAdItemColumns } from '@/modules/social-campaign-details/helpers/linked-social-ad-items.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import dynamicTableStyles from '@/layouts/details-page-layout/styles/dynamic-table.module.scss';
import styles from './unified-ad-item-list.module.scss';
import UnifiedNestedCreativeSection from './unified-nested-creative-section/unified-nested-creative-section.component';

interface UnifiedAdItemListInterface {
  campaign?: UnifiedCampaign;
  configData?: any;
  getSocialCampaignDetails?: KeyedMutator<UnifiedCampaign>;
  filteringDSPChannelCode?: ChannelCode;
  showNestedCreativeList?: boolean;
}

const UnifiedAdItemList: React.FC<UnifiedAdItemListInterface> = props => {
  const {
    campaign,
    configData,
    getSocialCampaignDetails,
    filteringDSPChannelCode,
    showNestedCreativeList = true,
  } = props;
  const router = useRouter();
  const { enableColumnHiding } = useConfigs();
  const { hasFullAccess } = useSocialCampaignPermission();
  const { getQueriesForAPI, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();
  const { handleSocialAdItemEdit, onSocialAdItemViewClick, onSuspendClick, onStatusClick } = useSocialAdItemHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const adItemSocialService = useMemo(() => new UnifiedAdItemService(), []);
  const { activeChannels } = useSocialChannels();

  const channelFilterOptions = useMemo(() => {
    const activeCodeSet = new Set(
      activeChannels.map(account => account.channelCode?.toUpperCase()).filter((code): code is string => Boolean(code)),
    );
    return (
      campaign?.dspChannels?.filter(
        (dsp): dsp is NonNullable<typeof dsp> =>
          dsp != null && Boolean(dsp.code) && activeCodeSet.has(dsp.code.toUpperCase()),
      ) ?? []
    ).map(dsp => ({
      label: dsp.name,
      value: dsp.code,
    }));
  }, [campaign?.dspChannels, activeChannels]);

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
              sort: getSortBy(columns, sortType as string, sortBy as string, 'id'),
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
      options: channelFilterOptions,
      placeholder: 'Channel',
      fallback: '',
      initialValue: getFilterQuery('channel'),
      operationKey: 'channel',
    },
  ] as const;

  const filterConfigs = [
    { key: 'status', mode: 'single' as const },
    { key: 'adType', mode: 'single' as const },
    { key: 'channel', mode: 'single' as const },
  ];

  const filterManager = createFilterManager(getFilterQuery, filterConfigs, filters, undefined, router);
  const clearAllFilters = filterManager.createClearAllFilters(
    ['tab'],
    {
      pageNo: 1,
      pageSize: 10,
      sortBy: 'id',
      sortType: '+',
    },
    [],
  );

  return (
    <div className={styles.container}>
      <div className={dynamicTableStyles.header_container}>
        <div className={dynamicTableStyles.filters_container}>
          <SearchInput
            placeholder="Search for Unified Ad items"
            initialValue={filters.search}
            onSearch={search => updateRegularQuery({ search })}
          />
          {filtersOptions.map(item => (
            <PriorityFilters
              key={item.operationKey}
              mode={item.mode}
              options={item.options}
              placeholder={item.placeholder}
              fallback={item.fallback}
              initialValue={item.initialValue}
              isOptionEqualToValue={(opt: any, value: any) => opt.value === value?.value}
              onChange={(selected: any) => updateFilterQuery(item.operationKey, selected)}
            />
          ))}
        </div>
        <div className={dynamicTableStyles.actions_container}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
        </div>
      </div>
      <DataTable
        columns={columns}
        data={(data?.data?.getUnifiedAdItems?.content as UnifiedAdItem[]) ?? []}
        loading={isLoading || isValidating}
        fallback={{
          title: 'No Linked Ad Item',
          description: 'Add a new ad item for this campaign by using the button on the top right.',
        }}
        border={false}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        enableRowExpansion={row => showNestedCreativeList && Boolean(row?.id)}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.data?.getUnifiedAdItems?.totalCount),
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
      >
        {({ original }) => <UnifiedNestedCreativeSection adItemId={original.id} />}
      </DataTable>
    </div>
  );
};

export default UnifiedAdItemList;
