import { useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import { StatusType, Wallet } from 'types';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { useQueryHelper } from '@/common/query-helper.hook';
import { SOCIAL_CAMPAIGN_STATUS } from '@/common/picker-options';
import { getSocialStatusFilter } from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import {
  getUnifiedCampaignForWalletColumns,
  WalletUnifiedCampaignTableRow,
} from '@/modules/wallet-details/helper/unified-campaign-for-wallet-column.helper';
import ChannelDropdown from '@/components/dropdowns/channel-dropdown.component';
import styles from './unified-campaign-for-wallet.module.scss';

interface UnifiedCampaignForWalletComponentProps {
  wallet: Wallet;
}

const UnifiedCampaignForWalletComponent: React.FC<UnifiedCampaignForWalletComponentProps> = ({ wallet }) => {
  const router = useRouter();
  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();
  const unifiedCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  const handleExpandRow = useCallback((campaignId: string) => {
    setExpandedRows(prev => ({
      ...prev,
      [campaignId]: !prev[campaignId],
    }));
  }, []);

  const columns = useMemo(
    () => getUnifiedCampaignForWalletColumns({ onExpandRow: handleExpandRow }),
    [handleExpandRow],
  );

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'statusId' },
    { key: 'channelCodesId' },
  ] as const);

  const { data, isValidating } = useSWR(
    wallet?.id ? { key: 'unifiedCampaignsByWalletId', walletId: wallet.id, filters } : null,
    async payload => {
      const { pageNo, pageSize, search, statusId, channelCodesId } = payload.filters;
      const statuses = getSocialStatusFilter(statusId, SOCIAL_CAMPAIGN_STATUS) as StatusType[] | undefined;

      const response = await unifiedCampaignService.getUnifiedCampaignsByWalletId(
        {
          walletId: payload.walletId,
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            search,
            ...(channelCodesId?.split(',').filter(Boolean).length && {
              channelCodes: channelCodesId.split(',').filter(Boolean),
            }),
            ...(statuses?.length && { statuses }),
          },
        },
        { silent: true },
      );

      return response?.getUnifiedCampaignsByWalletId;
    },
  );

  const tableData = useMemo(() => {
    if (!data?.content) return [];

    const flattenedData: WalletUnifiedCampaignTableRow[] = [];

    data.content.forEach(campaign => {
      const campaignId = campaign.id;
      const isExpanded = expandedRows[campaignId];
      const channelDetails = campaign.channelDetails ?? [];

      flattenedData.push({
        ...campaign,
        isExpanded,
        _isCampaign: true,
        _campaignId: campaignId,
      });

      if (isExpanded && channelDetails.length > 0) {
        channelDetails.forEach((channel, index) => {
          flattenedData.push({
            channelCode: channel.channelCode,
            channelName: channel.channelName,
            logoUrl: channel.logoUrl,
            status: channel.status,
            totalSpend: channel.totalSpend,
            adSpend: channel.adSpend,
            mediaFees: channel.mediaFees,
            platformFees: channel.platformFees,
            billedToDate: channel.billedToDate,
            _isChannel: true,
            _isLastChannel: index === channelDetails.length - 1,
            _campaignId: campaignId,
          });
        });
      }
    });

    return flattenedData;
  }, [data, expandedRows]);

  const getRowStyle = useCallback((row: WalletUnifiedCampaignTableRow) => {
    if (row._isChannel) {
      return { backgroundColor: '#F9FAFB' };
    }
    return undefined;
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.filters}>
        <SearchInput
          placeholder="Search for Campaigns"
          initialValue={getRegularQuery('search')}
          debounceTime={1000}
          onSearch={search => updateRegularQuery({ search })}
        />
        <ChannelDropdown
          dropdownOptions={{
            mode: 'single',
            fallback: 'All Channels',
            initialValue: getFilterQuery('channelCodes', 'single'),
            onChange: value => updateFilterQuery('channelCodes', value),
          }}
        />
        <PriorityFilters
          key={`status-${router.asPath}`}
          mode="multiple"
          placeholder="Status"
          fallback="All"
          initialValue={getFilterQuery('status', 'multiple')}
          options={SOCIAL_CAMPAIGN_STATUS}
          onChange={value => updateFilterQuery('status', value)}
        />
      </div>
      <DataTable
        columns={columns}
        data={tableData}
        loading={isValidating}
        fallback={{ title: 'No Campaigns Found' }}
        rowStyle={getRowStyle}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount ?? 0),
        }}
        onPaginationChange={(pageNo, pageSize) => {
          updateRegularQuery({ pageNo, pageSize }, { resetPage: false });
        }}
      />
    </div>
  );
};

export default UnifiedCampaignForWalletComponent;
