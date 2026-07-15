import { Row } from '@tanstack/react-table';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Chip, ColumnDef, createColumnHelper, carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import { GetUnifiedCampaignsByWalletIdQuery } from 'types';
import ROUTES from '@/common/routes';
import { LabelToolTip } from '@/components/tooltip';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import styles from '../components/Tabs/unified-campaign-for-wallet/unified-campaign-for-wallet.module.scss';

type WalletUnifiedCampaignRow = NonNullable<
  GetUnifiedCampaignsByWalletIdQuery['getUnifiedCampaignsByWalletId']['content'][number]
>;

export type WalletUnifiedCampaignTableRow = {
  id?: string;
  name?: string;
  status?: string | null;
  totalSpend?: number | null;
  adSpend?: number | null;
  mediaFees?: number | null;
  platformFees?: number | null;
  billedToDate?: number | null;
  channelDetails?: WalletUnifiedCampaignRow['channelDetails'];
  isExpanded?: boolean;
  _isCampaign?: boolean;
  _isChannel?: boolean;
  _isLastChannel?: boolean;
  _campaignId?: string;
  channelCode?: string;
  channelName?: string | null;
  logoUrl?: string | null;
};

type ColumnConfig = {
  onExpandRow: (campaignId: string) => void;
};

export const getUnifiedCampaignForWalletColumns = ({ onExpandRow }: ColumnConfig) => {
  const columnHelper = createColumnHelper<WalletUnifiedCampaignTableRow>();

  const isCampaign = (row: Row<WalletUnifiedCampaignTableRow>) => row.original._isCampaign === true;
  const isChannel = (row: Row<WalletUnifiedCampaignTableRow>) => row.original._isChannel === true;

  const columns: ColumnDef<WalletUnifiedCampaignTableRow, any>[] = [
    columnHelper.display({
      id: 'expand',
      header: '',
      size: 56,
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;
        const hasSubRows = isCampaign(row) && (data.channelDetails?.length ?? 0) > 0;

        if (hasSubRows) {
          return (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                if (data.id) {
                  onExpandRow(data.id);
                }
              }}
              className={styles.expand_button}
            >
              {data.isExpanded ? (
                <ChevronDown size={20} color={carterColors['brand-600']} />
              ) : (
                <ChevronRight size={20} color={carterColors['brand-600']} />
              )}
            </button>
          );
        }

        if (isCampaign(row)) {
          return <div className={styles.expand_spacer} />;
        }

        return null;
      },
    }),
    columnHelper.accessor('id', {
      header: 'ID',
      enableSorting: false,
      cell: info => {
        if (isChannel(info.row)) {
          return null;
        }
        return <Chip label={info.getValue()} disabled />;
      },
    }),
    columnHelper.display({
      id: 'name',
      header: 'Name',
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;

        if (isChannel(row)) {
          return (
            <Typography variant="body-semibold" color={carterColors['text-800']}>
              {data.channelName || '--'}
            </Typography>
          );
        }

        return (
          <LabelToolTip
            url={`${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${data.id}`}
            label={data.name || '--'}
            trimLength={30}
          />
        );
      },
    }),
    columnHelper.display({
      id: 'channel',
      header: 'Channel',
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;

        if (isChannel(row)) {
          if (!data.logoUrl) {
            return <>--</>;
          }
          return (
            <div className={styles.channel_logos}>
              <img src={data.logoUrl} alt="Channel logo" />
            </div>
          );
        }

        const logos = data.channelDetails?.map(channel => channel.logoUrl).filter((url): url is string => Boolean(url));
        if (!logos?.length) {
          return <>--</>;
        }
        return (
          <div className={styles.channel_logos}>
            {logos.map(url => (
              <img key={url} src={url} alt="Channel logo" />
            ))}
          </div>
        );
      },
    }),
    columnHelper.display({
      id: 'status',
      header: 'Status',
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;

        if (isChannel(row)) {
          return null;
        }

        return <StatusChip label={data.status || ''} />;
      },
    }),
    columnHelper.display({
      id: 'totalSpend',
      header: 'Total Spend',
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;

        if (isChannel(row)) {
          return <>--</>;
        }

        return <NumericHelper value={data.totalSpend} config={{ trimTo: 2 }} mode="currency" showTooltip />;
      },
    }),
    columnHelper.display({
      id: 'adSpend',
      header: 'Ad Spend',
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;
        return <NumericHelper value={data.adSpend} config={{ trimTo: 2 }} mode="currency" showTooltip />;
      },
    }),
    columnHelper.display({
      id: 'mediaFees',
      header: 'Media fees',
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;
        return <NumericHelper value={data.mediaFees} config={{ trimTo: 2 }} mode="currency" showTooltip />;
      },
    }),
    columnHelper.display({
      id: 'platformFees',
      header: 'Platform fees',
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;
        return <NumericHelper value={data.platformFees} config={{ trimTo: 2 }} mode="currency" showTooltip />;
      },
    }),
    columnHelper.display({
      id: 'billedToDate',
      header: 'Billed to date',
      enableSorting: false,
      cell: ({ row }) => {
        const data = row.original;
        return <NumericHelper value={data.billedToDate} config={{ trimTo: 2 }} mode="currency" showTooltip />;
      },
    }),
  ];

  return columns;
};
