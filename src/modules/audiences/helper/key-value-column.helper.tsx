import { AudienceTargetKeyValues, StatusType } from 'types';
import { ColumnDef, createColumnHelper, StatusChip } from 'shyftlabs-dsl';
import { NextRouter } from 'next/router';
import { DATE_FORMAT } from '@/common/constants';
import { convertToTitleCase } from '@/common/helpers';
import MoreMenu from '@/components/menu/menu.component';
import { LabelToolTip } from '@/components/tooltip';
import styles from '../styles/key-values-comp.module.scss';

type TGetKeyValueColumns = {
  hasAudienceEditAccess?: boolean;
  getParsedDate: Function;
  showStatusConfirmation: (keyValue: AudienceTargetKeyValues, status: StatusType) => void;
  router: NextRouter;
};

export const getKeyValueColumns = ({
  hasAudienceEditAccess,
  getParsedDate,
  showStatusConfirmation,
  router,
}: TGetKeyValueColumns) => {
  const columnHelper = createColumnHelper<AudienceTargetKeyValues>();

  const columns: ColumnDef<AudienceTargetKeyValues, any>[] = [
    columnHelper.accessor('name', {
      header: 'Name',
      enableSorting: true,

      size: 200,
      cell: info => (
        <LabelToolTip
          label={info.row.original.name}
          trimLength={30}
          url={hasAudienceEditAccess ? `/audience/key-values/${info.row.original.id}` : undefined}
        />
      ),
    }),

    columnHelper.accessor('targetingKey', {
      header: 'Targeting Key',
      size: 200,
      enableSorting: false,

      cell: info => <LabelToolTip label={info.row.original.targetingKey} />,
    }),

    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,

      size: 120,
      cell: info => <StatusChip label={info.row.original.status || ''} />,
    }),

    columnHelper.accessor('type', {
      header: 'Type',
      size: 120,
      enableSorting: false,

      cell: info => <p>{convertToTitleCase(info.row.original.type)}</p>,
    }),

    columnHelper.accessor('values', {
      header: 'Values',
      size: 200,
      enableSorting: false,

      cell: info => (
        <LabelToolTip label={Array.isArray(info.row.original.values) ? info.row.original.values.join(', ') : ''} />
      ),
    }),

    columnHelper.accessor('createdAt', {
      header: 'Date Added',
      size: 160,
      enableSorting: true,

      cell: info => <p>{getParsedDate(info.row.original.createdAt, DATE_FORMAT.MMM_DD_YYYY_HH_MM)}</p>,
    }),
  ];

  if (hasAudienceEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        enableSorting: false,

        size: 100,
        cell: info => {
          const options = [
            {
              label: 'Edit Key/Value',
              onClick: () => {
                router.push(`/audience/key-values/${info.row.original.id}`);
              },
            },
          ];

          if ([StatusType.Draft, StatusType.Inactive].includes(info.row.original.status || StatusType.Inactive)) {
            options.push({
              label: 'Enable Key/Value',
              onClick: () => showStatusConfirmation(info.row.original, StatusType.Active),
              //@ts-ignore TODO
              apply: (label: string) => <span className={styles.active_label}>{label}</span>,
            });
          }

          if (info.row.original.status === StatusType.Active) {
            options.push({
              label: 'Disable Key/Value',
              //@ts-ignore TODO
              apply: (label: string) => <span className={styles.delete_label}>{label}</span>,
              onClick: () => showStatusConfirmation(info.row.original, StatusType.Inactive),
            });
          }

          return <MoreMenu options={options} />;
        },
      }),
    );
  }

  return columns;
};
