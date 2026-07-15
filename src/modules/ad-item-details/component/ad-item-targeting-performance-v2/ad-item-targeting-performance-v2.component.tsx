import { Button, carterColors, CarterTabs, CarterTabType, Typography } from 'shyftlabs-dsl';
import { ReportType } from 'types';
import { DownloadIcon } from 'lucide-react';
import { useMemo } from 'react';
import { useSubTabChangeHelper } from '@/common/hooks/tab-change.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { DATE_FORMAT } from '@/common/constants';
import ReportService from '@/services/reports/reports.service';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { triggerDownloadByURL } from '@/common/helpers';
import { useAdItemDetailsView } from '../../context/ad-item-details-view.context';
import styles from './ad-item-targeting-performance-v2.module.scss';
import AdItemKeyword from './ad-item-keyword/ad-item-keyword.component';
import AdItemCategories from './ad-item-categories/ad-item-categories.component';
import AdItemAdTagPerformance from './ad-item-ad-tag/ad-item-ad-tag-performance.component';

const AdItemTargetingPerformanceV2 = () => {
  const { currentSubTab, handleSubTabChange } = useSubTabChangeHelper();
  const { targetingPerfNote } = useConfigs();
  const { timeZone } = useAccount();
  const { adItem } = useAdItemDetailsView();

  const startDate = DateTimeParser.tz(adItem?.startDate, timeZone);
  const endDate = DateTimeParser.tz(adItem?.endDate, timeZone);
  const today = DateTimeParser.tz(timeZone);

  const tabs = useMemo(() => {
    const baseTabs: Array<CarterTabType> = [];
    baseTabs.push({
      title: 'Keywords',
      component: AdItemKeyword,
    });
    baseTabs.push({
      title: 'Categories',
      component: AdItemCategories,
    });
    baseTabs.push({
      title: 'Ad Tags',
      component: AdItemAdTagPerformance,
    });
    return baseTabs;
  }, []);

  const handleDownloadReport = async () => {
    const reportService = new ReportService();

    const response = await reportService.createAdItemTargetingPerformanceReport({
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
    if (response?.createAdItemTargetingPerformanceReport?.url) {
      await triggerDownloadByURL(response.createAdItemTargetingPerformanceReport.url);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="h3-semibold" color={carterColors['text-900']}>
          Targeting Performance
        </Typography>
        <Button
          label="Download Report"
          icon={<DownloadIcon />}
          onClick={handleDownloadReport}
          iconPosition="left"
          variant="secondary"
          size="small"
          disabled={startDate.isAfter(today)}
        />
      </div>
      {!!targetingPerfNote && (
        <div className={styles.performance_note}>
          <Typography variant="caption-semibold" color={carterColors['text-700']}>
            {targetingPerfNote}
          </Typography>
        </div>
      )}
      <CarterTabs
        tabs={tabs}
        variant="pill"
        noPadding
        className={styles.tabs_container}
        activeTab={currentSubTab}
        onChange={handleSubTabChange}
      />
    </div>
  );
};

export default AdItemTargetingPerformanceV2;
