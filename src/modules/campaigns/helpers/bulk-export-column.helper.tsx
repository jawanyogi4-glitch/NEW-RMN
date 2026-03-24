import { Chip, ColumnDef, Typography, carterColors, createColumnHelper } from 'shyftlabs-dsl';
import { AdItem, Campaign, Creative } from 'types';
import { CloseIcon } from '@/lib/icons';

export const getCampaignTableColumns = (props?: { handleRemoveCampaign?: (campaignId: string) => void }) => {
  const columnHelper = createColumnHelper<Campaign>();
  const columns: ColumnDef<Campaign, any>[] = [];
  columns.push(
    columnHelper.accessor('id', {
      header: 'ID',
      size: 80,
      cell: info => <Chip label={info.getValue()} disabled />,
    }),
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => (
        <Typography variant="body-regular" color={carterColors['text-800']}>
          {info.getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser Name',
      cell: info => (
        <Typography variant="body-regular" color={carterColors['text-800']}>
          {info.getValue()}
        </Typography>
      ),
    }),
  );
  if (props?.handleRemoveCampaign) {
    columns.push(
      columnHelper.display({
        header: 'Options',
        cell: ({ row: { original: row } }) => {
          return (
            <CloseIcon
              size={18}
              color={carterColors['text-800']}
              onClick={() => props.handleRemoveCampaign!(row?.id ?? '')}
            />
          );
        },
      }),
    );
  }
  return columns;
};

export const getAdItemTableColumns = (props?: { handleRemoveAdItem?: (adItemId: string) => void }) => {
  const columnHelper = createColumnHelper<AdItem>();
  const columns: ColumnDef<AdItem, any>[] = [];
  columns.push(
    columnHelper.accessor('id', {
      header: 'Ad Item ID',
      size: 80,
      cell: info => <Chip label={info.getValue()} disabled />,
    }),
    columnHelper.accessor('name', {
      header: 'Ad Item name',
      cell: info => (
        <Typography variant="body-regular" color={carterColors['text-800']}>
          {info.getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor('campaignId', {
      header: 'Campaign ID',
      cell: info => <Chip label={info.getValue()} disabled />,
    }),
    columnHelper.accessor('campaignName', {
      header: 'Campaign Name',
      size: 80,
      cell: info => (
        <Typography variant="body-regular" color={carterColors['text-800']}>
          {info.getValue()}
        </Typography>
      ),
    }),
  );
  if (props?.handleRemoveAdItem) {
    columns.push(
      columnHelper.display({
        header: 'Options',
        cell: ({ row: { original: row } }) => {
          return (
            <CloseIcon
              size={18}
              color={carterColors['text-800']}
              onClick={() => props.handleRemoveAdItem!(row?.id ?? '')}
            />
          );
        },
      }),
    );
  }
  return columns;
};

export const getCreativeTableColumns = (props?: { handleRemoveCreative?: (creativeId: string) => void }) => {
  const columnHelper = createColumnHelper<Creative>();
  const columns: ColumnDef<Creative, any>[] = [];
  columns.push(
    columnHelper.accessor('id', {
      header: 'Creative ID',
      size: 80,
      cell: info => <Chip label={info.getValue()} disabled />,
    }),
    columnHelper.accessor('name', {
      header: 'Creative Name',
      cell: info => (
        <Typography variant="body-regular" color={carterColors['text-800']}>
          {info.getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor('adItemId', {
      header: 'Ad Item ID',
      size: 80,
      cell: info => <Chip label={info.getValue()} disabled />,
    }),
    columnHelper.accessor('adItemName', {
      header: 'Ad Item Name',
      cell: info => (
        <Typography variant="body-regular" color={carterColors['text-800']}>
          {info.getValue()}
        </Typography>
      ),
    }),
  );
  if (props?.handleRemoveCreative) {
    columns.push(
      columnHelper.display({
        header: 'Options',
        cell: ({ row: { original: row } }) => {
          return (
            <CloseIcon
              size={18}
              color={carterColors['text-800']}
              onClick={() => props.handleRemoveCreative!(row?.id ?? '')}
            />
          );
        },
      }),
    );
  }
  return columns;
};
