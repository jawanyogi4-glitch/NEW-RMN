import { Cohort, StatusType } from 'types';
import { NextRouter } from 'next/router';
import { createColumnHelper, ColumnDef, StatusChip } from 'shyftlabs-dsl';
import { colors } from '@/lib/material-ui/theme';
import { AudienceType, ExecutionStatus, Segment } from '@/models';
import MoreMenu from '@/components/menu/menu.component';
import { DATE_FORMAT } from '@/common/constants';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import styles from '../styles/cohort-listing.module.scss';

type TGetCohortColumn = {
  hasAudienceEditAccess?: boolean;
  getParsedDate: Function;
  showStatusConfirmation: (row: Cohort) => void;
  router: NextRouter;
};

export const getCohortColumn = ({
  hasAudienceEditAccess,
  getParsedDate,
  showStatusConfirmation,
  router,
}: TGetCohortColumn) => {
  const columnHelper = createColumnHelper<Segment>();
  const columns: ColumnDef<Segment, any>[] = [];
  columns.push(
    columnHelper.display({
      header: 'Name',
      enableSorting: true,
      cell: info => (
        <p style={{ width: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{info.row.original.name}</p>
      ),
    }),
    columnHelper.display({
      header: 'Source',
      cell: info => <span>{info.row.original.type === AudienceType.CSV ? 'CSV' : 'Snowflake'}</span>,
    }),

    columnHelper.display({
      header: 'Type',
      cell: info => (
        <span>
          {info.row.original.type === AudienceType.CSV
            ? 'Static'
            : info.row.original.type === AudienceType.DYNAMIC
            ? 'Dynamic'
            : 'Combination'}
        </span>
      ),
    }),

    columnHelper.display({
      header: 'Status',
      cell: info => <StatusChip label={info.row.original.isActive ? StatusType.Active : StatusType.Inactive} />,
    }),

    columnHelper.display({
      header: 'Execution Status',
      cell: info => {
        const status = info.row.original.executionStatus;
        return (
          <StatusChip
            label={
              status === ExecutionStatus.SUCCESS
                ? ExecutionStatus.SUCCESS
                : status === ExecutionStatus.FAILED
                ? ExecutionStatus.FAILED
                : ExecutionStatus.IN_PROGRESS
            }
            variant={(status === ExecutionStatus.IN_PROGRESS ? 'in_progress' : '') as any}
          />
        );
      },
    }),

    columnHelper.display({
      header: 'Last Sync',
      cell: info => (
        <span>
          {info.row.original.lastSync
            ? getParsedDate(info.row.original.lastSync, DATE_FORMAT.MMM_DD_YYYY_HH_MM)
            : '---'}
        </span>
      ),
    }),

    columnHelper.display({
      header: 'Last Successful Sync',
      cell: info => (
        <span>
          {info.row.original.lastSuccessfulSync
            ? getParsedDate(info.row.original.lastSuccessfulSync, DATE_FORMAT.MMM_DD_YYYY_HH_MM)
            : '---'}
        </span>
      ),
    }),

    columnHelper.accessor('advertisersList', {
      header: 'Advertiser Access',
      cell: info => {
        const row = info.row.original;
        const firstAccess = row.advertisersList?.[0];

        if (row.isOpenToAll) {
          return <p>All</p>;
        }

        return (
          <TableMoreItem
            title={firstAccess?.name || '-'}
            options={row.advertisersList?.map((item: any) => ({
              label: item.name,
            }))}
          />
        );
      },
    }),

    columnHelper.display({
      header: 'Date Added',
      enableSorting: true,
      cell: info => <p>{getParsedDate(info.row.original.createdAt, DATE_FORMAT.MMM_DD_YYYY_HH_MM)}</p>,
    }),
  );

  if (hasAudienceEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: () => <div className={styles.settings_label}>Options</div>,
        meta: {
          hidden: !hasAudienceEditAccess,
        },
        size: 40,
        cell: info => {
          const row = info.row.original;
          const options: any = [
            {
              label: 'Edit Audience',
              disabled: row.executionStatus === ExecutionStatus.IN_PROGRESS,
              onClick: () => {
                router.push(`/audience/segment/edit/${row.id}`);
              },
            },
          ];

          if (row.isActive) {
            options.push({
              label: 'Disable Audience',
              onClick: () => showStatusConfirmation(row as any),
              apply: (label: string) => <span style={{ color: colors.red400 }}>{label}</span>,
            });
          } else {
            options.push({
              label: 'Enable Audience',
              onClick: () => showStatusConfirmation(row as any),
              apply: (label: string) => <span style={{ color: colors.blue700 }}>{label}</span>,
            });
          }

          return (
            <div className={styles.settings_label}>
              <MoreMenu options={options} />
            </div>
          );
        },
      }),
    );
  }
  return columns;
};
