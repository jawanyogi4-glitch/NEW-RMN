import { carterColors, Chip, ColumnDef, createColumnHelper, Typography } from 'shyftlabs-dsl';
import { BulkRequest, BulkRequestCampaign, BulkRequestCampaignUpdate, BulkRequestError } from 'types';
import { LabelToolTip } from '@/components/tooltip';
import MoreMenu from '@/components/menu/menu.component';
import { convertToTitleCase, toTitleCase } from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
// TODO: Replace StatusChip with the one from DSL
import StatusChip from '@/components/status-chip/status-chip.component';
import {
  BulkRequestMode,
  BulkRequestModeEnum,
  ModuleTypes,
} from '@/modules/bulk-request-details/helpers/bulk-request.helper';
import styles from '../styles/bulk-campaign-import.module.scss';

type TGetBulkRequestColumns = {
  onViewClick: (campaign: BulkRequest) => void;
};

const dateTimeComponent = (date: string | Date | undefined) => (
  <DateTime date={date} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />
);

const typographyComponent = (value: string) => <Typography>{value ?? '--'}</Typography>;

export const getBulkRequestColumns = (options: TGetBulkRequestColumns) => {
  const { onViewClick } = options;
  const columnHelper = createColumnHelper<BulkRequest>();
  const columns: ColumnDef<BulkRequest, any>[] = [];
  columns.push(
    columnHelper.accessor('fileName', {
      header: 'File Name',
      enableSorting: true,
      cell: ({ row: { original: row } }) => (
        <LabelToolTip
          buttonProps={{
            style: { color: carterColors['links-blue'] },
          }}
          label={row.fileName ?? '--'}
          trimLength={20}
          onClick={() => onViewClick(row)}
        />
      ),
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: true,
      cell: ({ getValue }) => <StatusChip label={toTitleCase(getValue())} variant={getValue().toLowerCase()} />,
    }),
    columnHelper.accessor('errorCount', {
      header: 'Error',
      enableSorting: false,
      cell: ({ getValue }) => typographyComponent(getValue()),
    }),
    columnHelper.accessor('campaignCount', {
      header: 'Campaigns',
      enableSorting: false,
      cell: ({ getValue }) => typographyComponent(getValue()),
    }),
    columnHelper.accessor('adItemCount', {
      header: 'Ad Items',
      enableSorting: false,
      cell: ({ getValue }) => typographyComponent(getValue()),
    }),
    columnHelper.accessor('creativeCount', {
      header: 'Creatives',
      enableSorting: false,
      cell: ({ getValue }) => typographyComponent(getValue()),
    }),
    columnHelper.accessor('ownerId', {
      header: 'Owner ID',
      enableSorting: true,
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Owner',
      enableSorting: false,
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    columnHelper.display({
      header: 'Options',
      enableSorting: false,
      cell: ({ row: { original: row } }) => {
        const options: any[] = [];

        options.push({
          label: 'View File',
          apply: (label: string) => <Typography>{label}</Typography>,
          onClick: () => onViewClick(row),
        });

        return <MoreMenu options={options} />;
      },
    }),
  );

  return columns;
};

export const getBulkRequestErrorsListColumns = () => {
  const columnHelper = createColumnHelper<BulkRequestError>();
  const columns: ColumnDef<BulkRequestError, any>[] = [];
  columns.push(
    columnHelper.accessor('message', {
      header: 'Error',
      enableSorting: true,
      minSize: 500,
      cell: ({ getValue }) => (
        <div className={styles.no_wrap_text}>
          <Typography>{getValue() || '--'}</Typography>
        </div>
      ),
    }),
    columnHelper.accessor('moduleType', {
      header: 'Sheet',
      enableSorting: true,
      cell: ({ getValue }) => (
        <div className={styles.sheet_chip} data-variant={getValue()}>
          <Typography variant="body-medium" color={carterColors['text-800']}>
            {toTitleCase(getValue()) ?? '--'}
          </Typography>
        </div>
      ),
    }),

    columnHelper.accessor('rowNumber', {
      header: 'Row',
      enableSorting: true,

      cell: ({ getValue }) => typographyComponent(getValue()),
    }),
    columnHelper.accessor('columnNumber', {
      header: 'Columns',
      enableSorting: true,

      cell: ({ getValue }) => typographyComponent(getValue()),
    }),
    columnHelper.accessor('columnName', {
      header: 'Column Name',
      enableSorting: true,

      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
  );

  return columns;
};

const getBulkRequestCampaignsListColumns = () => {
  const columnHelper = createColumnHelper<BulkRequestCampaign>();
  const columns: ColumnDef<BulkRequestCampaign, any>[] = [];
  columns.push(
    columnHelper.accessor('campaignId', {
      header: 'Campaign ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('campaignName', {
      header: 'Campaign Name',
      enableSorting: true,
      cell: ({ getValue }) => <LabelToolTip label={getValue() as string} trimLength={50} />,
    }),
  );
  return columns;
};

const getBulkRequestAdItemListColumns = () => {
  const columnHelper = createColumnHelper<BulkRequestCampaign>();
  const columns: ColumnDef<BulkRequestCampaign, any>[] = [];
  columns.push(
    columnHelper.accessor('adItemId', {
      header: 'Ad Item ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('adItemName', {
      header: 'Ad Item Name',
      enableSorting: true,
      cell: ({ getValue }) => <LabelToolTip label={getValue()} trimLength={50} />,
    }),
    // TODO: Add later when BE adds support for this
    // ...getBulkRequestCampaignsListColumns(),
  );
  return columns;
};

const getBulkRequestCreativeListColumns = () => {
  const columnHelper = createColumnHelper<BulkRequestCampaign>();
  const columns: ColumnDef<BulkRequestCampaign, any>[] = [];
  columns.push(
    columnHelper.accessor('creativeId', {
      header: 'Creative ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('creativeName', {
      header: 'Creative Name',
      enableSorting: true,
      cell: ({ getValue }) => <LabelToolTip label={getValue()} trimLength={50} />,
    }),
    // ...getBulkRequestAdItemListColumns(),
  );
  return columns;
};

const getBulkRequestModuleSpecificColumns = (module: ModuleTypes) => {
  switch (module) {
    case ModuleTypes.CAMPAIGN:
      return getBulkRequestCampaignsListColumns();
    case ModuleTypes.ADITEM:
      return getBulkRequestAdItemListColumns();
    case ModuleTypes.CREATIVE:
      return getBulkRequestCreativeListColumns();
    default:
      return [];
  }
};

export const getBulkRequestDetailsListColumns = (module: ModuleTypes) => {
  const columnHelper = createColumnHelper<BulkRequestCampaign>();
  const columns: ColumnDef<BulkRequestCampaign, any>[] = [];
  const specificColumns = getBulkRequestModuleSpecificColumns(module);
  columns.push(
    ...specificColumns,
    columnHelper.accessor('jobId', {
      header: 'Job ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('advertiserId', {
      header: 'Advertiser ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser Name',
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Updated On',
      enableSorting: true,
      cell: ({ getValue }) => dateTimeComponent(getValue()),
    }),
    columnHelper.accessor('operationType', {
      header: 'Operation Type',
      enableSorting: true,
      cell: ({ getValue }) => convertToTitleCase(getValue() ?? '--'),
    }),
  );

  return columns;
};

const getBulkRequestCampaignUpdateModuleColumns = (module: ModuleTypes) => {
  const columnHelper = createColumnHelper<BulkRequestCampaignUpdate>();
  const columns: ColumnDef<BulkRequestCampaignUpdate, any>[] = [];
  switch (module) {
    case ModuleTypes.CAMPAIGN:
      columns.push(
        columnHelper.accessor('campaignId', {
          header: 'C. ID',
          cell: ({ getValue }) => <Chip label={getValue() ?? '--'} disabled />,
        }),
        columnHelper.accessor('campaignName', {
          header: 'Campaign Name',
          cell: ({ getValue }) => <LabelToolTip label={getValue() ?? '--'} trimLength={50} />,
        }),
      );
      break;
    case ModuleTypes.ADITEM:
      columns.push(
        columnHelper.accessor('adItemId', {
          header: 'Ad. ID',
          cell: ({ getValue }) => <Chip label={getValue() ?? '--'} disabled />,
        }),
        columnHelper.accessor('adItemName', {
          header: 'Ad Item Name',
          cell: ({ getValue }) => <LabelToolTip label={getValue() ?? '--'} trimLength={50} />,
        }),
        columnHelper.accessor('campaignName', {
          header: 'Campaign Name',
          cell: ({ getValue }) => <LabelToolTip label={getValue() ?? '--'} trimLength={30} />,
        }),
      );
      break;
    case ModuleTypes.CREATIVE:
      columns.push(
        columnHelper.accessor('creativeId', {
          header: 'Creative ID',
          cell: ({ getValue }) => <Chip label={getValue() ?? '--'} disabled />,
        }),
        columnHelper.accessor('creativeName', {
          header: 'Creative Name',
          cell: ({ getValue }) => <LabelToolTip label={getValue() ?? '--'} trimLength={50} />,
        }),
        columnHelper.accessor('adItemName', {
          header: 'Ad Item Name',
          cell: ({ getValue }) => <LabelToolTip label={getValue() ?? '--'} trimLength={30} />,
        }),
      );
      break;
    default:
      break;
  }
  return columns;
};

export const getBulkRequestCampaignUpdateListColumns = (module: ModuleTypes, bulkRequestMode?: BulkRequestMode) => {
  const moduleColumns = getBulkRequestCampaignUpdateModuleColumns(module);
  if (bulkRequestMode === BulkRequestModeEnum.Import) {
    return moduleColumns;
  }
  const columnHelper = createColumnHelper<BulkRequestCampaignUpdate>();
  return [
    ...moduleColumns,
    columnHelper.accessor('rowNumber', {
      header: 'Row #',
      enableSorting: true,
      cell: ({ getValue }) => typographyComponent(String(getValue() ?? '--')),
    }),
    columnHelper.accessor('columnName', {
      header: 'Column Name',
      enableSorting: true,
      cell: ({ getValue }) => <Typography trimLength={25}>{getValue() ?? '--'}</Typography>,
    }),
    columnHelper.accessor('newValue', {
      header: 'New Value',
      enableSorting: true,
      cell: ({ getValue }) => <Typography trimLength={40}>{getValue() ?? '--'}</Typography>,
    }),
    columnHelper.accessor('oldValue', {
      header: 'Original Value',
      enableSorting: true,
      cell: ({ getValue }) => <Typography trimLength={40}>{getValue() ?? '--'}</Typography>,
    }),
  ];
};
