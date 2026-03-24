import { Button, CarterAccordion, carterColors, CarterRadioGroup, DataTable, Typography } from 'shyftlabs-dsl';
import { AdItem, ReportType } from 'types';
import { DownloadIcon } from 'lucide-react';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { DATE_FORMAT, KeywordTypeCustom } from '@/common/constants';
import ReportService from '@/services/reports/reports.service';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { triggerDownloadByURL } from '@/common/helpers';
import useUser from '@/contexts/user-data/user-data.hook';
import { useAdItemDetailsView } from '../../context/ad-item-details-view.context';
import useAdItemTargetingPerformance from '../../helper/ad-item-targeting-performance.helper';
import KeywordCategoryChart from './keyword-category-chart/keyword-category-chart.component';
import styles from './ad-item-targeting-performance.module.scss';

const AdItemTargetingPerformance = () => {
  const { targetingPerfNote } = useConfigs();
  const { isPublisher } = useUser();
  const { timeZone } = useAccount();
  const { adItem } = useAdItemDetailsView();

  const startDate = DateTimeParser.tz(adItem?.startDate, timeZone);
  const endDate = DateTimeParser.tz(adItem?.endDate, timeZone);
  const today = DateTimeParser.tz(timeZone);

  const handleDownloadReport = async () => {
    const reportService = new ReportService();

    const response = await reportService.createAdItemTargetingReport({
      report: {
        name: `${adItem?.name}_${DateTimeParser().format(DATE_FORMAT.TIME_STAMP)}`,
        reportPeriodStart: `${startDate.format('YYYY-MM-DD')}T00:00:00`,
        reportPeriodEnd: today.isBefore(endDate)
          ? today.format('YYYY-MM-DDTHH:mm:ss')
          : `${endDate.format('YYYY-MM-DD')}T23:59:59`,
        type: ReportType.AdItemTargeting,
        coverAllAdItem: false,
        coverageAdItemIds: [adItem?.id as string],
      },
    });
    if (response?.createAdItemTargetingReport?.url) {
      triggerDownloadByURL(response.createAdItemTargetingReport.url);
    }
  };

  const {
    selectedKeywordType,
    availablePageCategoryTypeOptions,
    isCategoryType,
    chart,
    categoryTable,
    keywordTable,
    adTagTable,
    handleKeywordTypeChange,
    onAccordionClick,
  } = useAdItemTargetingPerformance({ adItem: adItem as AdItem });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="h3-semibold" color={carterColors['text-900']}>
          Targeting Performance
        </Typography>
        {isPublisher && (
          <Button
            label="Download Report"
            icon={<DownloadIcon />}
            onClick={handleDownloadReport}
            iconPosition="left"
            variant="secondary"
            size="small"
            disabled={startDate.isAfter(today)}
          />
        )}
      </div>
      {!!targetingPerfNote && (
        <div className={styles.performance_note}>
          <Typography variant="caption-semibold" color={carterColors['text-700']}>
            {targetingPerfNote}
          </Typography>
        </div>
      )}
      <CarterAccordion variant="secondary" title="Keywords + Category" onClick={() => onAccordionClick('category')}>
        <CarterRadioGroup
          value={selectedKeywordType}
          options={availablePageCategoryTypeOptions}
          className={styles.radio_group}
          radioFirst={true}
          onValueChange={value => {
            handleKeywordTypeChange(value as KeywordTypeCustom);
          }}
        />
        <KeywordCategoryChart
          data={chart.data}
          height={50}
          barSize={32}
          isLoading={chart.loading}
          isCategoryType={isCategoryType}
        />
        {isCategoryType ? (
          <DataTable
            enableColumnHiding={false}
            fixedColumns={{ left: 1, right: 0 }}
            columns={categoryTable.columns}
            loading={categoryTable.loading}
            data={categoryTable.data}
            pagination={categoryTable.pagination}
            onPaginationChange={categoryTable.handlePagination}
          />
        ) : (
          <DataTable
            enableColumnHiding={false}
            fixedColumns={{ left: 1, right: 0 }}
            columns={keywordTable.columns}
            loading={keywordTable.loading}
            data={keywordTable.data}
            pagination={keywordTable.pagination}
            onPaginationChange={keywordTable.handlePagination}
          />
        )}
      </CarterAccordion>
      <CarterAccordion variant="secondary" title="Ad Tags selects in Ad Item" onClick={() => onAccordionClick('adTag')}>
        <DataTable
          enableColumnHiding={false}
          fixedColumns={{ left: 1, right: 0 }}
          columns={adTagTable.columns}
          loading={adTagTable.loading}
          data={adTagTable.data}
          pagination={adTagTable.pagination}
          onPaginationChange={adTagTable.handlePagination}
        />
      </CarterAccordion>
    </div>
  );
};

export default AdItemTargetingPerformance;
