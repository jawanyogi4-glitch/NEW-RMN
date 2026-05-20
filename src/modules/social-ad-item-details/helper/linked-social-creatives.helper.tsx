import { carterColors, Chip, ColumnDef, createColumnHelper, Tooltip } from 'shyftlabs-dsl';
import { UnifiedCreative } from 'types';
import { LabelToolTip } from '@/components/tooltip';
import MoreMenu from '@/components/menu/menu.component';
import { getCreativeOptionsSocialCampaign } from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import { InfoIcon } from '@/lib/icons';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { convertToTitleCase } from '@/common/helpers';
import { getStatusChipForSocialCampaign } from '@/modules/social-campaigns/helpers/social-campaign-columns.helper';

type TLinkedSocialCreativeColumns = {
  hasEditAccess?: boolean;
  onEditClick: (creative: UnifiedCreative) => void;
  onSuspendClick: (creative: UnifiedCreative, handleConfirmSuccess?: () => void) => void;
  onStatusClick: (creative: UnifiedCreative, handleConfirmSuccess?: () => void) => void;
  onViewDetailsClick: (creative: UnifiedCreative) => void;
};

export const getLinkedSocialCreativeColumns = (options: TLinkedSocialCreativeColumns) => {
  const { onEditClick, onSuspendClick, onStatusClick, onViewDetailsClick, hasEditAccess } = options;
  const columnHelper = createColumnHelper<UnifiedCreative>();
  const columns: ColumnDef<UnifiedCreative, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      enableSorting: true,
      cell: ({ row }) => (
        <LabelToolTip
          onClick={() => onViewDetailsClick(row.original)}
          label={row.original.name as string}
          trimLength={20}
          buttonProps={{
            style: { color: carterColors['links-blue'], textDecorationLine: 'underline' },
          }}
        />
      ),
    }),
    columnHelper.accessor('id', {
      header: 'Creative ID',
      enableSorting: true,
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('adItemId', {
      header: 'Ad Item ID',
      enableSorting: true,
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: true,
      cell: ({ row }) => getStatusChipForSocialCampaign(row.original),
    }),
    columnHelper.accessor('type', {
      header: 'Ad Type',
      enableSorting: false,
      cell: info => info.getValue(),
    }),
    columnHelper.accessor('size', {
      header: 'Creative Size',
      enableSorting: false,
      cell: ({ row }) => {
        const sizes = row.original.size;
        if (!sizes || !Array.isArray(sizes)) return '--';
        return <TableMoreItem options={sizes.map((item: string) => ({ label: convertToTitleCase(item) }))} />;
      },
    }),
    columnHelper.accessor('impressions', {
      header: 'Impressions',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('cpc', {
      header: 'Average CPC',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('roas', {
      header: 'ROAS',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created Date',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Updated Date',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
  );

  if (hasEditAccess) {
    columns.push(
      columnHelper.display({
        header: 'Options',
        enableSorting: false,
        cell: ({ row: { original: row } }) => {
          if (row.status === 'ARCHIVED' || row.status === 'INACTIVE') {
            return (
              <Tooltip title="Creative is archived">
                <InfoIcon />
              </Tooltip>
            );
          } else {
            const options = getCreativeOptionsSocialCampaign(row, {
              onEditClick,
              onStatusClick,
              onSuspendClick,
              onViewDetailsClick,
              hasEditPermission: hasEditAccess,
            });
            return <MoreMenu options={options} />;
          }
        },
      }),
    );
  }

  return columns;
};
