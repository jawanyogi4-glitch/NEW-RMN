import {
  ColumnDef,
  Tooltip,
  StatusChip,
  carterColors,
  createColumnHelper,
  CarterSwitch,
  Typography,
} from 'shyftlabs-dsl';
import { RefreshCw } from 'lucide-react';
import { OffsiteCampaign, OffsiteCampaignError, OffsiteStatusType } from 'types';
import Image from 'next/image';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { RoundingTooltip } from '@/components/tooltip';
import { budgetDivideByHundred } from '@/common/social.helper';
import SocialChannel from '@/components/social-channel/social-channel.component';
import styles from '../styles/channel-breakdown-tab.module.scss';
import channelStatusStyles from '../styles/channel-status.module.scss';

type TGetChannelPerformanceSummaryColumns = {
  handleChannelStatus: (row: OffsiteCampaign, status: string) => void;
};

export const getChannelPerformanceSummaryColumns = (config: TGetChannelPerformanceSummaryColumns) => {
  const { handleChannelStatus } = config;
  const columnHelper = createColumnHelper<OffsiteCampaign>();
  const columns: ColumnDef<OffsiteCampaign, any>[] = [];

  columns.push(
    columnHelper.accessor('dspChannel', {
      header: 'Channel',
      enableSorting: true,
      cell: ({ row }) => {
        return (
          <SocialChannel
            redirectUrl={row.original.status !== 'UNKNOWN' ? row.original._links?.self?.href : undefined}
            name={row.original.dspChannelName}
            logoUrl={row.original.dspLogoUrl as string}
          />
        );
      },
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      size: 120,
      enableSorting: false,
      cell: ({ row }) => {
        const { status, nextAction } = row.original;
        const isActive = nextAction === OffsiteStatusType.Paused;
        const _isPaused = nextAction === OffsiteStatusType.Active;
        const isFailed = status === 'FAILED';
        const hasToggle = nextAction === 'ACTIVE' || nextAction === 'PAUSED';
        const hasRetry = nextAction === 'RETRY';

        return (
          <div className={`${styles.status_cell} ${!hasToggle && !hasRetry ? styles.centered : ''}`}>
            {hasToggle && (
              <CarterSwitch
                id="channel-status-switch"
                checked={isActive}
                disabled={isFailed}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                  const checked = event.target.checked;
                  if (!isFailed) {
                    handleChannelStatus(row.original, checked ? OffsiteStatusType.Active : OffsiteStatusType.Paused);
                  }
                }}
              />
            )}
            {hasRetry && (
              <Tooltip title="Retry sync">
                <RefreshCw
                  size={16}
                  color={carterColors['orange-700']}
                  cursor="pointer"
                  onClick={() => handleChannelStatus(row.original, 'RETRY')}
                />
              </Tooltip>
            )}
            <StatusChip label={status || ''} />
          </div>
        );
      },
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ getValue }) => (
        <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} roundOff />
      ),
    }),
    columnHelper.accessor('lastSyncedAt', {
      header: 'Last Synced At',
      enableSorting: false,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.display({
      id: 'budget',
      header: () => <RoundingTooltip>Total vs Remaining Budget</RoundingTooltip>,
      cell: ({ row }) => {
        const totalBudget = budgetDivideByHundred(row.original.totalBudget);
        const remainingBudget = budgetDivideByHundred(row.original.remainingBudget);
        const spentBudget = totalBudget - remainingBudget;
        const spentPercentage = totalBudget > 0 ? (spentBudget / totalBudget) * 100 : 0;

        return (
          <div style={{ minWidth: 150 }}>
            <div style={{ display: 'flex', marginBottom: 4 }}>
              <NumericHelper value={totalBudget} config={{ trimTo: 2 }} fallback="--" />
              &nbsp;/&nbsp;
              <NumericHelper value={remainingBudget} config={{ trimTo: 2 }} fallback="--" />
            </div>
            <div
              style={{
                width: '100%',
                height: 6,
                backgroundColor: carterColors['grey-200'],
                borderRadius: 3,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.min(spentPercentage, 100)}%`,
                  height: '100%',
                  background:
                    spentPercentage > 80
                      ? `linear-gradient(90deg, ${carterColors['green-500']} 0%, ${carterColors['yellow-500']} 50%, ${carterColors['red-500']} 100%)`
                      : `linear-gradient(90deg, ${carterColors['green-500']} 0%, ${carterColors['yellow-500']} 100%)`,
                  borderRadius: 3,
                }}
              />
            </div>
          </div>
        );
      },
      size: 180,
    }),
    columnHelper.accessor('spend', {
      enableSorting: false,
      header: 'Spend',
      cell: info => (
        <NumericHelper
          value={budgetDivideByHundred(info.getValue())}
          config={{ trimTo: 2 }}
          showTooltip
          fallback="--"
        />
      ),
      size: 120,
    }),
    columnHelper.accessor('impressions', {
      enableSorting: false,
      header: 'Impressions',
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} mode="none" fallback="--" />,
      size: 120,
    }),
    columnHelper.accessor('clicks', {
      enableSorting: false,
      header: 'Clicks',
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} mode="none" fallback="--" />,
      size: 120,
    }),
    columnHelper.accessor('ctr', {
      enableSorting: false,
      header: 'CTR',
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} mode="percentage" fallback="--" />,
      size: 120,
    }),
    columnHelper.accessor('ecpm', {
      enableSorting: false,
      header: 'eCPM',
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} fallback="--" mode='currency' />,
      size: 120,
    }),
    columnHelper.accessor('roas', {
      enableSorting: false,
      header: 'ROAS',
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} fallback="--" />,
      size: 120,
    }),
  );

  return columns;
};

export const getOffsiteErrorsColumns = () => {
  const columnHelper = createColumnHelper<OffsiteCampaignError>();
  const columns: ColumnDef<OffsiteCampaignError, any>[] = [];

  columns.push(
    columnHelper.accessor('occurredAt', {
      id: 'occurredAt',
      header: 'Timestamp',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />,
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
