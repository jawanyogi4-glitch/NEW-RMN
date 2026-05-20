import React, { useMemo } from 'react';
import { DataTable, StatusChip, Typography } from 'shyftlabs-dsl';
import useSWR, { KeyedMutator } from 'swr';
import { UnifiedCampaign } from 'types';
import { useQueryHelper } from '@/common/query-helper.hook';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { RequiresAttentionComponent } from '@/modules/social-dashboard/component/requires-attention/requires-attention.component';
import { getOffsiteErrorsColumns } from '../../helpers/channels.helper';

import styles from '../../styles/channel-breakdown-tab.module.scss';

interface LinkedChannelBreakdownInterface {
  campaignId?: string;
  getSocialCampaignDetails?: KeyedMutator<UnifiedCampaign>;
}

const ChannelBreakdownTabComponent: React.FC<LinkedChannelBreakdownInterface> = props => {
  const { campaignId } = props;
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);

  const { getQueriesForAPI, updateRegularQuery } = useQueryHelper();

  const errorsFilters = getQueriesForAPI([
    { key: 'errorsPageNo', defaultValue: 1 },
    { key: 'errorsPageSize', defaultValue: 10 },
    { key: 'errorsSortType', defaultValue: '-' },
    { key: 'errorsSortBy', defaultValue: 'occurredAt' },
  ] as const);

  const { data: errorsList } = useSWR(
    campaignId && errorsFilters ? { key: 'social-campaign-errors', errorsFilters, campaignId } : null,
    async payload => {
      const { errorsPageNo, errorsPageSize, errorsSortType, errorsSortBy } = payload.errorsFilters;
      return payload.campaignId
        ? socialCampaignService.getOffsiteErrors(
          {
            unifiedCampaignId: Number(payload.campaignId),
            page: Number(errorsPageNo),
            pageSize: Number(errorsPageSize),
            sort: `${errorsSortType}${errorsSortBy}`,
          },
          { silent: true },
        )
        : undefined;
    },
  );

  const errorColumns = useMemo(() => getOffsiteErrorsColumns(), []);
  const totalErrors = errorsList?.totalCount || 0;

  return (
    <div className={styles.container}>
      {totalErrors > 0 ? (
        <div className={styles.channel_table}>
          <div className={styles.table_header}>
            <Typography variant="body-large-semibold">Errors</Typography>
            <StatusChip label={`${totalErrors} Errors`} variant="deleted" />
          </div>
          <DataTable
            columns={errorColumns as any}
            hideFoundInfo
            fixedColumns={{ left: 0, right: 0 }}
            enableColumnHiding={false}
            data={(errorsList?.content ?? []).filter((item): item is NonNullable<typeof item> => item !== null)}
            pagination={{
              pageNo: Number(errorsFilters.errorsPageNo),
              pageSize: Number(errorsFilters.errorsPageSize),
              totalCount: totalErrors,
            }}
            onPaginationChange={(pageNo, pageSize) => {
              updateRegularQuery(
                {
                  errorsPageNo: pageNo,
                  errorsPageSize: pageSize,
                },
                { resetPage: false },
              );
            }}
          />
        </div>
      ) : (
        <RequiresAttentionComponent
          status="good"
          message="Everything Looks Good! No Issues Found."
          startDate={null}
          endDate={null}
          showLabel={false}
        />
      )}
    </div>
  );
};

export default ChannelBreakdownTabComponent;
