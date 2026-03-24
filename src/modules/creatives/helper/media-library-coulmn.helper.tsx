import { carterColors, createColumnHelper, Typography } from 'shyftlabs-dsl';
import { MediaCatalog } from 'types';
import { LabelToolTip } from '@/components/tooltip';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import MoreMenu from '@/components/menu/menu.component';
import { CopyIcon } from '@/lib/icons';
import { showAlert } from '@/redux/actions';
import { toTitleCase } from '@/common/helpers';

type TGetMediaLibraryColumns = {
  onDetailsClick: (mediaCatalog: MediaCatalog) => void;
  onEditClick: (mediaCatalog: MediaCatalog) => void;
  onSuspendClick: (mediaCatalog: MediaCatalog) => void;
};

export const getMediaLibraryColumns = (options: TGetMediaLibraryColumns) => {
  const { onDetailsClick, onEditClick, onSuspendClick } = options;
  const columnHelper = createColumnHelper<MediaCatalog>();
  const columns: any = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      enableSorting: true,
      cell: ({ getValue, row: { original: row } }) => (
        <LabelToolTip
          buttonProps={{
            style: { color: carterColors['links-blue'], fontWeight: 600 },
          }}
          label={getValue()}
          onClick={() => onDetailsClick(row)}
        />
      ),
    }),
    columnHelper.accessor('sizeType', {
      header: 'Type',
      enableSorting: true,
      cell: ({ getValue }) => <Typography variant="body-semibold">{toTitleCase(getValue())}</Typography>,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser',
      enableSorting: false,
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    columnHelper.accessor('dimension', {
      header: 'Dimension',
      enableSorting: true,
      cell: ({ getValue }) => <Typography>{getValue() ? `${getValue()} px` : '--'}</Typography>,
    }),
    columnHelper.accessor('contentUrl', {
      header: 'Link',
      enableSorting: true,
      cell: ({ getValue }) => (
        <div style={{ display: 'flex', gap: '10px' }}>
          <CopyIcon
            size={20}
            style={{ color: carterColors['brand-400'], cursor: 'pointer' }}
            onClick={(e) => {
              e.preventDefault();
              navigator.clipboard.writeText(getValue() ?? '');
              showAlert({ title: 'Copied data to clipboard', variant: 'info' });
            }}
          />
          <Typography trimLength={20}>{getValue()}</Typography>
        </div>
      ),
    }),
    columnHelper.accessor('createdAt', {
      header: 'Uploaded On',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime hideTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.display({
      id: 'options',
      enableSorting: false,
      header: 'Options',
      cell: ({ row: { original: row } }) => {
        const options: any[] = [];
        options.push({
          label: 'View',
          onClick: () => onDetailsClick(row),
        });
        options.push({
          label: 'Edit',
          apply: (label: string) => <Typography color={carterColors['brand-500']}>{label}</Typography>,
          onClick: () => onEditClick(row),
        });
        options.push({
          label: 'Delete',
          apply: (label: string) => <Typography color={carterColors['red-500']}>{label}</Typography>,
          onClick: () => onSuspendClick(row),
        });
        return <MoreMenu options={options} />;
      },
    }),
  );
  return columns;
};
