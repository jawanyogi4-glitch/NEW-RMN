import { carterColors, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import { AuditEntry } from 'types';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import styles from '@/modules/social-campaign-details/components/tabs/optimization-tab/tabs/changes-tab/changes-tab.module.scss';

export const getChangeTabColumns = () => {
  const columnHelper = createColumnHelper<AuditEntry>();

  const columns: ColumnDef<AuditEntry, any>[] = [
    columnHelper.accessor('createdAt', {
      size: 30,
      cell: ({ getValue }) => <DateTime date={getValue() ?? ''} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('executionType', {
      size: 10,
      minSize: 10,
      cell: ({ getValue }) => {
        const value = getValue() ?? '';
        return (
          <div
            className={styles.dot}
            style={{
              background: value.toLowerCase() === 'auto' ? carterColors['green-700'] : carterColors['brand-600'],
            }}
          />
        );
      },
    }),
    columnHelper.accessor('executionType', {
      size: 15,
      minSize: 15,
      cell: ({ getValue }) => {
        const value = getValue() ?? '';
        const variant = value.toLowerCase() === 'auto' ? 'active' : 'completed';
        return <StatusChip label={value} variant={variant} />;
      },
    }),
    columnHelper.accessor('reason', {
      cell: ({ getValue }) => (
        <Typography variant="body-medium" color={carterColors['text-900']}>
          {getValue() ?? ''}
        </Typography>
      ),
    }),
  ];

  return columns;
};
