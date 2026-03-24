import { useMemo, useState } from 'react';
import useSWR from 'swr';
import capitalize from 'lodash/capitalize';
import { CarterDateRangePicker, CarterLineChart, PerformanceCardMultiple } from 'shyftlabs-dsl';
import { DateOrTimeView } from '@mui/x-date-pickers';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { Skeleton } from '@/lib/material-ui';
import WalletService from '@/services/wallet/wallet.service';
import DateService from '@/services/date-service/date.service';
import { numericHelper, formatNumber } from '@/common/helpers';
import useAccount from '@/contexts/account/account-data.hook';
import useDateParser from '@/common/hooks/data-parser.hook';
import { DATE_FORMAT, datePickerView } from '@/common/constants';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import styles from '../styles/wallet-summary.module.scss';
import {
  getWalletSummaryGraphData,
  getWalletSummaryOverview,
  getWalletSummaryYAxisDifference,
  TWalletOverviewArr,
  WalletOverviewKey,
} from '../helpers/wallet-summary.helper';
import { walletChartLines, WalletDatePickerCustomStyle } from '../common/wallet.common';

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
        <p className={styles.title}>Wallet Performance</p>
        <CarterDateRangePicker
          value={{ startDate: selectedDate.startDate, endDate: selectedDate.endDate }}
          withTimezone
          timeZone={timeZone}
          className={styles.date_picker_container}
          calendarProps={{
            startDatePicker: {
              views: datePickerView.default as DateOrTimeView[],
              format: DATE_FORMAT.MM_DD_YYYY,
              className: styles.date_picker,
              sx: WalletDatePickerCustomStyle,
              label: 'Start Date',
              minDateTime: minimumStartDate,
              maxDateTime: selectedDate.endDate,
            },
            endDatePicker: {
              views: datePickerView.default as DateOrTimeView[],
              format: DATE_FORMAT.MM_DD_YYYY,
              className: styles.date_picker,
              sx: WalletDatePickerCustomStyle,
              label: 'End Date',
              disablePast: false,
              minDateTime: selectedDate.startDate,
              maxDateTime: DateTimeParser.tz(timeZone),
            },
          }}
          onChange={({ startDate, endDate }: any) => {
            if (!startDate || !endDate) {
              setSelectedDate({ ...new DateService().getDateRange('last_7_days', timeZone) });
            } else {
              setSelectedDate({
                startDate,
                endDate,
              });
            }
          }}
        />
      </div>
      <PerformanceCardMultiple
        onItemClick={(key: string) => handleOverviewClick(key as WalletOverviewKey)}
        data={walletOverview}
        isLoading={isLoading}
        activeKey={activeOverview}
      />
      <div className={styles.graph_title_container}>
        <span className={styles.graph_title}>Wallet Overview</span>
        <div className={styles.graph_legend}>
          <span>{activeItem?.item?.[0]?.title}</span>
          {activeItem?.item?.[1]?.title && <span data-previous>{activeItem?.item?.[1]?.title}</span>}
        </div>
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
    </div>
  );
};

export default WalletSummary;
