import { carterColors, DataTable, Typography } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import useSWR from 'swr';
import { AuditEntry, UnifiedCampaign } from 'types';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { getChangeTabColumns } from '@/modules/social-campaign-details/helpers/change-tab.helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import NoChangesPlaceholder from '../../common/no-changes-placeholder.component';
import styles from './changes-tab.module.scss';

interface INChangesTabConfiguration {
  campaign?: UnifiedCampaign;
}

const ChangesTab = ({ campaign }: INChangesTabConfiguration) => {
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { getQueriesForAPI, updateRegularQuery } = useQueryHelper();
  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
  ] as const);

  const { data: changeLogData } = useSWR(
    {
      key: 'campaign-optimization-change-history',
      socialCampaignId: campaign?.id,
      pageNo: filters.pageNo,
      pageSize: filters.pageSize,
    },
    payload => {
      return payload.socialCampaignId
        ? socialCampaignService.getOffsiteOptimisationAuditLogs(
            {
              campaignId: payload.socialCampaignId,
              page: Number(filters.pageNo),
              pageSize: Number(filters.pageSize),
            },
            { silent: true },
          )
        : undefined;
    },
  );
  const changeLogs = (changeLogData?.content ?? []) as AuditEntry[];
  const totalCount = changeLogData?.totalCount ?? 0;

  const columns = getChangeTabColumns();
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          Change History
        </Typography>
      </div>
      <div className={styles.body_container}>
        {totalCount > 0 ? (
          <DataTable
            columns={columns}
            data={changeLogs}
            hideHeader={true}
            hideFoundInfo={true}
            horizontalLines={true}
            verticalLines={false}
            tableLayout="fixed"
            fixedColumns={{ left: 0, right: 0 }}
            pagination={{
              pageNo: Number(filters.pageNo),
              pageSize: Number(filters.pageSize),
              totalCount: totalCount ?? 0,
            }}
            onPaginationChange={(pageNo: number, pageSize: number) => {
              updateRegularQuery({ pageNo, pageSize }, { resetPage: false });
            }}
          />
        ) : (
          <NoChangesPlaceholder message="No changes found" withPadding />
        )}
      </div>
    </div>
  );
};

export default ChangesTab;
