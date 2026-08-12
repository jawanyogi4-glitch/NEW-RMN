import { ColumnDef, StatusChip, carterColors, createColumnHelper, Typography } from 'shyftlabs-dsl';
import { OffsiteCampaignError } from 'types';
import Image from 'next/image';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import channelStatusStyles from '../styles/channel-status.module.scss';

export const getOffsiteErrorsColumns = () => {
  const columnHelper = createColumnHelper<OffsiteCampaignError>();
  const columns: ColumnDef<OffsiteCampaignError, any>[] = [];

  columns.push(
    columnHelper.accessor('occurredAt', {
      id: 'occurredAt',
      header: 'Timestamp',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 180,
    }),
    columnHelper.display({
      id: 'channel',
      header: 'Channel',
      enableSorting: false,
      size: 180,
      cell: ({ row }) => {
        const { dspName, dspLogoUrl } = row.original;
        return (
          <div className={channelStatusStyles.channel_name_cell}>
            {dspLogoUrl && <Image alt={dspName || 'channel'} src={dspLogoUrl} width={24} height={24} />}
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              {dspName || row.original.dspChannel || '—'}
            </Typography>
          </div>
        );
      },
    }),
    columnHelper.accessor(row => row.severity ?? row.level ?? '', {
      id: 'errorLevel',
      header: 'Error Level',
      enableSorting: true,
      cell: ({ row }) => {
        const label = row.original.severity || row.original.level || '';
        return <StatusChip label={label} />;
      },
      size: 180,
    }),
    columnHelper.accessor('message', {
      id: 'message',
      header: 'Message',
      enableSorting: false,
      cell: ({ getValue }) => (
        <div className={channelStatusStyles.error_message_cell}>
          <Typography variant="body-regular" color={carterColors['text-700']}>
            {getValue()}
          </Typography>
        </div>
      ),
      size: 360,
    }),
  );

  return columns;
};
