import { useMemo, useState, type ReactNode } from 'react';
import useSWR from 'swr';
import capitalize from 'lodash/capitalize';
import { Banknote, FileChartLine, Layers, ReceiptText, Wallet } from 'lucide-react';
import { CarterLineChart } from 'shyftlabs-dsl';
import { carterColors, DateRangePicker, MetricCard, type MetricCardVariant, Typography } from 'carter-dsl';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { Skeleton } from '@/lib/material-ui';
import WalletService from '@/services/wallet/wallet.service';
import DateService from '@/services/date-service/date.service';
import { numericHelper, formatNumber } from '@/common/helpers';
import useAccount from '@/contexts/account/account-data.hook';
import useDateParser from '@/common/hooks/data-parser.hook';
import { DATE_FORMAT } from '@/common/constants';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import {
  getWalletSummaryGraphData,
  getWalletSummaryOverview,
  getWalletSummaryYAxisDifference,
  TWalletOverviewArr,
  WalletOverviewKey,
} from '../../helper/wallet-summary.helper';
import styles from './wallet-summary.module.scss';

const walletChartLines = [
  {
    dataKey: 'available',
    color: '#F77F00',
    activeDot: { r: 8 },
  },
  {
    dataKey: 'total',
    color: '#4895EF',
  },
];

const METRIC_CARD_META: Record<WalletOverviewKey, { variant: MetricCardVariant; icon: ReactNode }> = {
  total_budget: { variant: 'success', icon: <Wallet /> },
  credit_budget: { variant: 'danger', icon: <Banknote /> },
  io_budget: { variant: 'warning', icon: <FileChartLine /> },
  allocated_budget: { variant: 'info', icon: <Layers /> },
  ad_spent: { variant: 'warning', icon: <ReceiptText /> },
};

const WalletSummary = () => {
  const { timeZone, account } = useAccount();
  const { pickerMinDate } = useConfigs();

  const [selectedDate, setSelectedDate] = useState<{
    startDate: DateTimeType;
    endDate: DateTimeType;
  }>({
    ...new DateService().getDateRange('last_7_days', timeZone),
  });

  const walletService = useMemo(() => new WalletService(), []);

  const minimumStartDate = account?.createdAt ? DateTimeParser(account.createdAt) : DateTimeParser(pickerMinDate);

  const { getParsedDate } = useDateParser();

  const [activeOverview, setActiveOverview] = useState<WalletOverviewKey>('total_budget');
  const [walletOverview, setWalletOverview] = useState<TWalletOverviewArr[]>([]);

  const { isLoading } = useSWR(
    { key: 'wallet-summary', selectedDate },
    payload =>
      walletService.getWalletSummary(
        {
          filters: {
            walletSummaryFromDate: `${getParsedDate(payload.selectedDate.startDate, DATE_FORMAT.YYYYMMDD)}T00:00:00`,
            walletSummaryToDate: `${getParsedDate(payload.selectedDate.endDate, DATE_FORMAT.YYYYMMDD)}T23:59:59`,
          },
        },
        { silent: true },
      ),
    {
      onSuccess: response => {
        const overview = getWalletSummaryOverview(response?.walletSummary);
        setWalletOverview(overview);
      },
    },
  );

  const handleOverviewClick = (type: WalletOverviewKey) => {
    setActiveOverview(type);
  };

  const activeItem = walletOverview.find(item => item.key === activeOverview);

  const dateRangeLabel = `${getParsedDate(selectedDate.startDate, DATE_FORMAT.MMM_DD)}–${getParsedDate(
    selectedDate.endDate,
    DATE_FORMAT.MMM_DD_YYYY,
  )}`;

  const graphData = getWalletSummaryGraphData(
    selectedDate,
    [
      { key: 'total', value: activeItem?.item[0]?.periodValues ?? [] },
      { key: 'available', value: activeItem?.item[1]?.periodValues ?? [] },
    ],
    getParsedDate,
  );

  const yAxisRange = getWalletSummaryYAxisDifference(graphData);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.header_content}>
          <Typography variant="body-strong" color={carterColors['text-primary']}>
            Wallet Performance
          </Typography>
          <Typography variant="label-small" color={carterColors['text-secondary']}>
            Daily trend over {dateRangeLabel}
          </Typography>
        </div>
        <DateRangePicker
          value={{
            start: selectedDate.startDate.toDate(),
            end: selectedDate.endDate.toDate(),
          }}
          timezone={timeZone}
          valueOutput="timezone"
          minimumDate={minimumStartDate.toDate()}
          maximumDate={DateTimeParser.tz(timeZone).toDate()}
          inceptionDate={minimumStartDate.toDate()}
          defaultPresetId="last_7_days"
          onDateChange={({ start, end }) => {
            if (!start || !end) {
              setSelectedDate({ ...new DateService().getDateRange('last_7_days', timeZone) });
              return;
            }
            setSelectedDate({
              startDate: DateTimeParser(start).tz(timeZone),
              endDate: DateTimeParser(end).tz(timeZone),
            });
          }}
        />
      </div>

      <div className={styles.metrics_row}>
        {walletOverview.map(metric => {
          const primary = metric.item[0];
          const secondary = metric.item[1];
          const meta = METRIC_CARD_META[metric.key];

          return (
            <MetricCard
              key={metric.key}
              className={styles.metric_card}
              label={primary.title}
              value={primary.value}
              change={secondary?.value}
              trend="up"
              hideTrendIcon
              loading={isLoading}
              variant={meta.variant}
              icon={meta.icon}
              selected={activeOverview === metric.key}
              onClick={() => handleOverviewClick(metric.key)}
            />
          );
        })}
      </div>

      <div className={styles.overview_header}>
        <Typography variant="body-strong" color={carterColors['text-primary']}>
          Wallet Overview
        </Typography>
        <Typography variant="label-small" color={carterColors['text-secondary']}>
          Budget consumed {dateRangeLabel} · click a metric above to switch
        </Typography>
      </div>

      {isLoading ? (
        <Skeleton sx={{ transform: 'unset' }} height={273} />
      ) : (
        <div className={styles.graph_container}>
          <CarterLineChart
            data={graphData}
            lines={walletChartLines}
            height={273}
            tooltipFormatter={(value, _name, props) => [formatNumber(value), capitalize(props.dataKey)]}
            numericHelper={numericHelper}
            gridVertical={false}
            gridDashArray="0"
            yAxisDomain={[yAxisRange.extraMinItem, yAxisRange.extraMaxItem]}
          />
        </div>
      )}

      <div className={styles.graph_legend}>
        {activeItem?.item?.[0]?.title && (
          <Typography
            as="span"
            variant="label-small"
            color={carterColors['text-secondary']}
            className={styles.legend_item}
            data-series="total"
          >
            {activeItem.item[0].title}
          </Typography>
        )}
        {activeItem?.item?.[1]?.title && (
          <Typography
            as="span"
            variant="label-small"
            color={carterColors['text-secondary']}
            className={styles.legend_item}
            data-series="available"
          >
            {activeItem.item[1].title}
          </Typography>
        )}
      </div>
    </div>
  );
};

export default WalletSummary;
