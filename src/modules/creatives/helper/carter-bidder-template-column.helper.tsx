import { OffsiteTemplateDto, StatusType } from 'types';
import { createColumnHelper, ColumnDef, Chip, Typography, carterColors, StatusChip } from 'shyftlabs-dsl';
import DateParser from '@/components/date-parser/date-parser.component';
import { DATE_FORMAT } from '@/common/constants';
import MoreMenu from '@/components/menu/menu.component';

type TCarterBidderTemplateColumns = {
  hasFullAccess?: boolean;
  onEditClick: (template: OffsiteTemplateDto) => void;
  onStatusUpdate: (template: OffsiteTemplateDto, updateType: StatusType) => void;
};

export const getCarterBidderTemplateColumns = (options: TCarterBidderTemplateColumns) => {
  const columnHelper = createColumnHelper<OffsiteTemplateDto>();

  const columns: ColumnDef<OffsiteTemplateDto, any>[] = [];
  const { hasFullAccess, onEditClick, onStatusUpdate } = options;

  columns.push(
    columnHelper.accessor('templateName', {
      id: 'templateName',
      header: 'Template Name',
      enableHiding: false,
      cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
    }),
    columnHelper.accessor('id', {
      id: 'id',
      header: 'Template ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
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
      id: 'dateAdded',
      header: 'Date Added',
      cell: ({ row }) => <DateParser date={row.original.createdAt} format={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.display({
      id: 'enabled',
      header: 'Status',
      cell: ({ row }) => {
        return (
          <StatusChip
            variant={row.original.enabled ? 'active' : 'inactive'}
            label={row.original.enabled ? StatusType.Active : StatusType.Inactive}
          />
        );
      },
    }),
  );
  if (hasFullAccess) {
    columns.push(
      columnHelper.display({
        id: 'options',
        header: 'Options',
        cell: ({ row }) => {
          const options: any = [
            {
              label: 'Edit Template',
              apply: (label: string) => <Typography>{label}</Typography>,
              onClick: () => onEditClick(row?.original),
            },
          ];
          if (row.original.enabled) {
            options.push({
              label: 'Disable Template',
              apply: (label: string) => <Typography color={carterColors['red-500']}>{label}</Typography>,
              onClick: () => onStatusUpdate(row.original, StatusType.Inactive),
            });
          } else {
            options.push({
              label: 'Enable Template',
              apply: (label: string) => <Typography color={carterColors['links-blue']}>{label}</Typography>,
              onClick: () => onStatusUpdate(row.original, StatusType.Active),
            });
          }

          return <MoreMenu options={options} />;
        },
      }),
    );
  }

  return columns;
};
