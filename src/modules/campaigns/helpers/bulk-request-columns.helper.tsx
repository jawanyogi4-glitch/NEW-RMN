import {
  Badge,
  Chip,
  ColumnDef,
  createColumnHelper,
  HyperLink,
  Typography,
} from 'carter-dsl';
import { BulkRequest, BulkRequestCampaign, BulkRequestCampaignUpdate, BulkRequestError } from 'types';
import MoreMenu from '@/components/menu/menu.component';
import { convertToTitleCase, toTitleCase } from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import {
  BulkRequestMode,
  BulkRequestModeEnum,
  ModuleTypes,
} from '@/modules/bulk-request-details/helpers/bulk-request.helper';
import ROUTES from '@/common/routes';
import { getStatusChipIntent } from '@/common/status-chip.helper';
import styles from '../styles/bulk-campaign-import.module.scss';

type TGetBulkRequestColumns = {
  onViewClick: (campaign: BulkRequest) => void;
};

const dateTimeComponent = (date: string | Date | undefined) => (
  <DateTime date={date} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
);

const typographyComponent = (value: string) => (
  <Typography variant="body-medium">{value ?? '--'}</Typography>
);

export const getBulkRequestColumns = (options: TGetBulkRequestColumns) => {
  const { onViewClick } = options;
  const columnHelper = createColumnHelper<BulkRequest>();
  const columns: ColumnDef<BulkRequest, any>[] = [];
  columns.push(
    columnHelper.accessor('fileName', {
      header: 'File Name',
      enableSorting: true,
      cell: ({ row: { original: row } }) => (
        <HyperLink
          href="#"
          variant="body-medium"
          length={20}
          onClick={(e) => { e.preventDefault(); onViewClick(row); }}
        >
          {row.fileName ?? '--'}
        </HyperLink>
      ),
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: true,
      cell: ({ getValue }) => (
        <Chip
          label={toTitleCase(getValue())}
          intent={getStatusChipIntent(getValue())}
          size="small"
        />
      ),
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
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
    }),
    columnHelper.accessor('ownerName', {
      header: 'Owner',
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={20}>
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.display({
      id: 'options',
      header: 'Options',
      enableSorting: false,
      cell: ({ row: { original: row } }) => {
        const options: any[] = [];

        options.push({
          label: 'View File',
          apply: (label: string) => (
            <Typography variant="body-medium">{label}</Typography>
          ),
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
          <Typography variant="body-medium">{getValue() || '--'}</Typography>
        </div>
      ),
    }),
    columnHelper.accessor('moduleType', {
      header: 'Sheet',
      enableSorting: true,
      cell: ({ getValue }) => (
        <div className={styles.sheet_chip} data-variant={getValue()}>
          <Typography variant="body-medium">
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
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={20}>
          {getValue()}
        </Typography>
      ),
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
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
    }),
    columnHelper.accessor('campaignName', {
      header: 'Campaign Name',
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={50}>
          {getValue() as string}
        </Typography>
      ),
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
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
    }),
    columnHelper.accessor('adItemName', {
      header: 'Ad Item Name',
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={50}>
          {getValue()}
        </Typography>
      ),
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
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
    }),
    columnHelper.accessor('creativeName', {
      header: 'Creative Name',
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={50}>
          {getValue()}
        </Typography>
      ),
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
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
    }),
    columnHelper.accessor('advertiserId', {
      header: 'Advertiser ID',
      cell: ({ getValue }) => <Badge size="medium">{getValue()}</Badge>,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser Name',
      cell: ({ getValue }) => (
        <Typography variant="body-medium">{getValue()}</Typography>
      ),
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Updated On',
      enableSorting: true,
      cell: ({ getValue }) => dateTimeComponent(getValue()),
    }),
    columnHelper.accessor('operationType', {
      header: 'Operation Type',
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography variant="body-medium">
          {convertToTitleCase(getValue() ?? '--')}
        </Typography>
      ),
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
          cell: ({ getValue }) => <Badge size="medium">{getValue() ?? '--'}</Badge>,
        }),
        columnHelper.accessor('campaignName', {
          header: 'Campaign Name',
          cell: ({ getValue }) => (
            <Typography variant="body-medium" length={50}>
              {getValue() ?? '--'}
            </Typography>
          ),
        }),
      );
      break;
    case ModuleTypes.ADITEM:
      columns.push(
        columnHelper.accessor('adItemId', {
          header: 'Ad. ID',
          cell: ({ getValue }) => <Badge size="medium">{getValue() ?? '--'}</Badge>,
        }),
        columnHelper.accessor('adItemName', {
          header: 'Ad Item Name',
          cell: ({ getValue }) => (
            <Typography variant="body-medium" length={50}>
              {getValue() ?? '--'}
            </Typography>
          ),
        }),
        columnHelper.accessor('campaignName', {
          header: 'Campaign Name',
          cell: ({ getValue }) => (
            <Typography variant="body-medium" length={30}>
              {getValue() ?? '--'}
            </Typography>
          ),
        }),
      );
      break;
    case ModuleTypes.CREATIVE:
      columns.push(
        columnHelper.accessor('creativeId', {
          header: 'Creative ID',
          cell: ({ getValue }) => <Badge size="medium">{getValue() ?? '--'}</Badge>,
        }),
        columnHelper.accessor('creativeName', {
          header: 'Creative Name',
          cell: ({ getValue }) => (
            <Typography variant="body-medium" length={50}>
              {getValue() ?? '--'}
            </Typography>
          ),
        }),
        columnHelper.accessor('adItemName', {
          header: 'Ad Item Name',
          cell: ({ getValue }) => (
            <Typography variant="body-medium" length={30}>
              {getValue() ?? '--'}
            </Typography>
          ),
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
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={25}>
          {getValue() ?? '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('newValue', {
      header: 'New Value',
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={40}>
          {getValue() ?? '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('oldValue', {
      header: 'Original Value',
      enableSorting: true,
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={40}>
          {getValue() ?? '--'}
        </Typography>
      ),
    }),
  ];
};
