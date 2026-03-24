import { OffsiteCohort, StatusType } from 'types';
import { NextRouter } from 'next/router';
import { createColumnHelper, ColumnDef, StatusChip, Typography, carterColors } from 'shyftlabs-dsl';
import MoreMenu, { MenuItemProps } from '@/components/menu/menu.component';
import DateParser from '@/components/date-parser/date-parser.component';
import { DATE_FORMAT } from '@/common/constants';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import styles from '../styles/cohort-listing.module.scss';

type TGetOffsiteCohortColumn = {
  hasAudienceEditAccess?: boolean;
  showStatusConfirmation: (row: OffsiteCohort) => void;
  router: NextRouter;
};

export const getOffsiteCohortColumn = ({
  hasAudienceEditAccess,
  showStatusConfirmation,
  router,
}: TGetOffsiteCohortColumn) => {
  const columnHelper = createColumnHelper<OffsiteCohort>();
  const columns: ColumnDef<OffsiteCohort, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      id: 'name',
      header: 'Name',
      enableHiding: false,
    }),
    columnHelper.display({
      id: 'channels',
      header: 'Channels',
      cell: ({ row }) => {
        return (
          <div className="channel-logo-container">
            {row.original.channels && row.original.channels.length > 0
              ? row.original.channels.map(channel => (
                  <img
                    key={channel?.id}
                    src={channel?.logoUrl ?? ''}
                    className="channel-logo channel-logo-large"
                    alt={`${channel?.name ?? 'Channel'} logo`}
                  />
                ))
              : '--'}
          </div>
        );
      },
    }),
    columnHelper.display({
      id: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusChip label={row.original.isActive ? StatusType.Active : StatusType.Inactive} />,
    }),
    columnHelper.display({
      id: 'executionStatus',
      header: 'Execution Status',
      cell: ({ row }) => <StatusChip label={row.original.backgroundJob?.status as string} />,
    }),
    columnHelper.display({
      id: 'advertiserAccess',
      header: 'Advertiser Access',
      cell: ({ row }) => {
        const isOpenToAll = row.original.isOpenToAll;
        if (isOpenToAll) {
          return 'All';
        }
        return <TableMoreItem options={row.original.advertiserList ?? []} dataKey="advertiserName" />;
      },
    }),
    columnHelper.display({
      id: 'dateAdded',
      header: 'Date Added',
      cell: ({ row }) => <DateParser date={row.original.createdAt} format={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
  );

  if (hasAudienceEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: () => <div className={styles.settings_label}>Options</div>,
        cell: ({ row }) => {
          const cohort = row.original;
          const options: Array<MenuItemProps> = [
            {
              label: 'Edit Audience',
              disabled: cohort.backgroundJob?.status === 'IN_PROGRESS',
              onClick: () => {
                router.push(`/audience/segment/edit/${cohort.id}?destination=offsite`);
              },
            },
          ];

          if (cohort.isActive) {
            options.push({
              label: 'Disable Audience',
              onClick: () => showStatusConfirmation(cohort),
              apply: label => <Typography color={carterColors['red-500']}>{label}</Typography>,
            });
          } else {
            options.push({
              label: 'Enable Audience',
              onClick: () => showStatusConfirmation(cohort),
              apply: label => <Typography color={carterColors['brand-700']}>{label}</Typography>,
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
