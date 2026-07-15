import { OffsiteTemplateDto, StatusType } from 'types';
import { createColumnHelper, ColumnDef, Chip, Typography, carterColors, StatusChip } from 'shyftlabs-dsl';
import DateParser from '@/components/date-parser/date-parser.component';
import { DATE_FORMAT } from '@/common/constants';
import MoreMenu from '@/components/menu/menu.component';
import {
  parseOffsiteTemplateChannelConfiguration,
  type OffsiteTemplateChannelPlacement,
} from '@/modules/social-campaign-forms/creative/utils/native-cards-template.util';

function formatChannelCodeLabel(channelCode: string): string {
  const parts = channelCode.split('_').filter(Boolean);
  if (parts.length === 0) return channelCode;
  return parts.map(p => p.charAt(0) + p.slice(1).toLowerCase()).join(' ');
}

/** One row per logical channel so the template table does not repeat the same DSP logo for every placement. */
function dedupeChannelConfigurationRows(rows: OffsiteTemplateChannelPlacement[]): OffsiteTemplateChannelPlacement[] {
  const byChannel = new Map<string, OffsiteTemplateChannelPlacement>();
  for (const row of rows) {
    const key = row.channelName;
    if (!key) continue;
    const existing = byChannel.get(key);
    if (!existing) {
      byChannel.set(key, row);
      continue;
    }
    const score = (r: OffsiteTemplateChannelPlacement) =>
      (r.dspLogoUrl ? 2 : 0) + (r.dspChannelName ? 1 : 0) + (r.placementName ? 0.5 : 0);
    if (score(row) > score(existing)) {
      byChannel.set(key, row);
    }
  }
  return Array.from(byChannel.values());
}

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
      cell: ({ getValue }) => (
        <Typography variant="body-regular" color={carterColors['text-900']} trimLength={40}>
          {getValue() ?? ''}
        </Typography>
      ),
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
        const template = row.original;
        const fromConfiguration = dedupeChannelConfigurationRows(
          parseOffsiteTemplateChannelConfiguration(template.channelConfiguration),
        );

        if (fromConfiguration.length > 0) {
          return (
            <div className="channel-logo-container">
              {fromConfiguration.map(c => {
                const label = (c.dspChannelName && c.dspChannelName.trim()) || formatChannelCodeLabel(c.channelName);
                const src = c.dspLogoUrl?.trim();
                const reactKey = `${c.channelName}-${c.placementId}`;
                return src ? (
                  <img
                    key={reactKey}
                    src={src}
                    className="channel-logo channel-logo-large"
                    alt={`${label} logo`}
                    title={label}
                  />
                ) : (
                  <span key={reactKey} title={label}>
                    <Typography variant="caption-regular" color={carterColors['text-700']}>
                      {label}
                    </Typography>
                  </span>
                );
              })}
            </div>
          );
        }

        if (template.channels && template.channels.length > 0) {
          return (
            <div className="channel-logo-container">
              {template.channels.map(channel => (
                <img
                  key={channel?.id}
                  src={channel?.logoUrl ?? ''}
                  className="channel-logo channel-logo-large"
                  alt={`${channel?.name ?? 'Channel'} logo`}
                />
              ))}
            </div>
          );
        }
      },
    }),
    columnHelper.accessor('createdAt', {
      id: 'createdAt',
      header: 'Date Added',
      enableSorting: true,
      cell: ({ row }) => <DateParser date={row.original.createdAt} format={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('enabled', {
      id: 'enabled',
      header: 'Status',
      enableSorting: false,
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
