import { ColumnDef, createColumnHelper, Typography } from 'shyftlabs-dsl';
import { ActivityLog, Maybe } from 'types';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { toTitleCase } from '@/common/helpers';
import ActivityChangesItem from '@/modules/campaign-details/component/tabs/activity-log/activity-changes-item.component';

export const getYieldSSPActivityLogsColumn = ({ userId }: { userId?: string }) => {
  const columnHelper = createColumnHelper<Maybe<ActivityLog>>();
  const columns: ColumnDef<Maybe<ActivityLog>, any>[] = [];
  columns.push(
    columnHelper.accessor('createdAt', {
      header: 'Date Time Stamp',
      enableSorting: false,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 120,
    }),
    columnHelper.display({
      header: 'User',
      enableSorting: false,
      cell: ({ row: { original: row } }) => (
        <Typography>
          {row?.userName ?? 'System'} {row?.userId === userId ? '(You)' : ''}
        </Typography>
      ),
    }),
    columnHelper.display({
      header: 'Activity',
      enableSorting: false,
      cell: ({ row: { original: row } }) => <Typography>{toTitleCase(row?.activityType ?? '')}</Typography>,
      size: 400,
    }),
    columnHelper.display({
      header: 'Changes',
      enableSorting: false,
      cell: ({ row: { original: row } }) => <ActivityChangesItem activity={row as ActivityLog} />,
      size: 220,
    }),
  );
  return columns;
};
