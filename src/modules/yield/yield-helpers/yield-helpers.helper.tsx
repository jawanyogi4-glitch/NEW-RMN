import { DailyMetric, YieldNetworkPerformanceResponse } from 'types';
import { Chips, Typography } from 'shyftlabs-dsl';
import { numericHelper, toTitleCase } from '@/common/helpers';
import ROUTES from '@/common/routes';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import YieldListingComponent from '../components/yield-listing/yield-listing.component';
import styles from '../submodules/createYield/create-yield.module.scss';
import { YieldDashboardOverviewList, YieldFormInput } from './yield.interface';

export const YieldHelper = {
  title: 'Yield',
  createPage: ROUTES.YIELD.CREATE,
  create: 'Create Yield Group',
  header: 'Yield Groups Overview',
  tabs: {
    yieldGroup: {
      title: 'Yield Group',
      component: YieldListingComponent,
    },
    yieldPartner: {
      title: 'Yield Partner',
      component: YieldListingComponent,
    },
    yieldKeywordCategory: {
      title: 'Yield Keyword Category',
      component: YieldListingComponent,
    },
  },
};

export const getYieldSummaryOverview = (
  summary?: YieldNetworkPerformanceResponse,
): Array<YieldDashboardOverviewList> => {
  const overview: any[] = [];

  overview.push({
    key: 'totalRequests',
    item: [
      {
        title: 'Total Request',
        value: numericHelper(Number(summary?.totalRequests?.currentTotalValue), { trimTo: 5 }),
        periodValues: summary?.totalRequests?.currentPeriodValues ?? [],
      },
      {
        title: 'Total Response',
        value: numericHelper(Number(summary?.totalResponses?.currentTotalValue), {
          trimTo: 5,
        }),
        periodValues: summary?.totalResponses?.currentPeriodValues ?? [],
      },
    ],
  });
  overview.push({
    key: 'fillRate',
    item: [
      {
        title: 'Fill Rate',
        value: numericHelper(Number(summary?.fillRate?.currentTotalValue), {
          append: '%',
          appendPosition: 'end',
          trimTo: 5,
        }),
        periodValues: summary?.fillRate?.currentPeriodValues ?? [],
      },
      {
        title: 'CTR',
        value: numericHelper(Number(summary?.ctr?.currentTotalValue), {
          append: '%',
          appendPosition: 'end',
          trimTo: 5,
        }),
        periodValues: summary?.ctr?.currentPeriodValues ?? [],
      },
    ],
  });
  overview.push({
    key: 'totalImpressions',
    item: [
      {
        title: 'Impressions',
        value: numericHelper(summary?.totalImpressions?.currentTotalValue ?? ''),
        periodValues: summary?.totalImpressions?.currentPeriodValues ?? [],
      },
      {
        title: 'Ad Spend',
        value: numericHelper(summary?.overallAdSpend?.currentTotalValue ?? '', {
          append: '$',
          trimTo: 5,
        }),
        periodValues: summary?.overallAdSpend?.currentPeriodValues ?? [],
      },
    ],
  });
  overview.push({
    key: 'totalClicks',
    item: [
      {
        title: 'Clicks',
        value: numericHelper(summary?.totalClicks?.currentTotalValue ?? ''),
        periodValues: summary?.totalClicks?.currentPeriodValues ?? [],
      },
      {
        title: 'eCPM',
        value: numericHelper(summary?.eCPM?.currentTotalValue ?? '', {
          append: '$',
          appendPosition: 'end',
        }),
        periodValues: summary?.eCPM?.currentPeriodValues ?? [],
      },
    ],
  });

  return overview;
};

export const getYieldProgressArray = (values: YieldFormInput) => {
  const {
    name,
    dealType,
    adType,
    adTagIds,
    iframeBusterLinks,
    priority,
    pmpDealId,
    pdDealId,
    bidType,
    floorPrice,
    floorPriceCurrency,
    pageCategories,
    keywords,
    keywordType,
    excludedKeywords,
    excludeKeywordType,
    keyValues = [],
    cohortList,
    linkedSSPIds,
  } = values;
  const dataArr = [];

  const addIfExists = (label: string, value: any) => {
    if (value !== undefined && value !== null && value !== '') {
      return { label, value };
    }
    return null;
  };

  const configData = [
    addIfExists('Yield Name', name),
    addIfExists('Deal Type', dealType),
    addIfExists('Ad Type', adType),
    addIfExists('Ad Tags', adTagIds?.map(item => item?.name).join(', ')),
    addIfExists('SSP Linked', linkedSSPIds?.map(item => item?.label).join(', ')),
    addIfExists('iframeBusterLinks', iframeBusterLinks),
    addIfExists('Priority', priority),
    addIfExists('PMP ID', pmpDealId),
    addIfExists('PD Deal ID', pdDealId),
  ].filter(Boolean);

  dataArr.push({
    title: 'Configuration',
    data: configData,
  });

  const budgetData = [
    addIfExists('Bid type', bidType),
    addIfExists('Floor Price', numericHelper(floorPrice, { append: '$', appendPosition: 'start', trimTo: 2 })),
    addIfExists('Floor Price Currency', floorPriceCurrency),
  ].filter(Boolean);

  dataArr.push({
    title: 'Budget',
    data: budgetData,
  });

  const audienceData = [
    addIfExists('Page Categories', pageCategories?.map(item => item?.name).join(', ')),
    addIfExists(`Keywords ${keywordType ? `(${toTitleCase(keywordType)})` : ''}`, keywords?.join(', ')),
    addIfExists(
      `Negative Keywords ${excludeKeywordType ? `(${toTitleCase(excludeKeywordType)})` : ''}`,
      excludedKeywords?.join(', '),
    ),
    addIfExists(
      'Key/Values',
      keyValues.some(item => item.name) ? (
        <div className={styles.key_values_wrapper}>
          {keyValues
            .filter(item => item.name)
            ?.map(item => (
              <div key={item.name}>
                <Typography>{item?.name}</Typography>
                <Chips options={item.values ?? []} fallback="--" />
              </div>
            ))}
        </div>
      ) : null,
    ),
    addIfExists('Audience Cohort', cohortList?.map(item => item?.name).join(', ')),
  ].filter(Boolean);

  dataArr.push({
    title: 'Audience Targeting',
    data: audienceData,
  });

  return { title: 'Yield Group Summary', data: dataArr };
};

export const getYieldSummaryGraphData = (
  slot: { startDate: DateTimeType; endDate: DateTimeType },
  values: { key: 'available' | 'total'; value: DailyMetric[] }[],
  getParsedDate: Function,
) => {
  const startDate = slot.startDate.clone();
  const endDate = slot.endDate.clone();
  const finalResult: any[] = [];
  const resMap: Map<string, DailyMetric[]> = new Map();

  if (values) {
    values.forEach(entry => {
      resMap.set(entry.key, entry.value);
    });
  }

  const available = resMap.get('available');
  const total = resMap.get('total');

  while (startDate.isSameOrBefore(endDate)) {
    const someObj: {
      total: number | null;
      timestamp: string;
      available: number | null;
    } = { total: null, timestamp: getParsedDate(startDate), available: null };

    if (total?.length) {
      const totalStamp = total.find(
        item => DateTimeParser(item.timestamp).format(DATE_FORMAT.MMM_DD_YYYY) === someObj.timestamp,
      );
      if (totalStamp?.value) {
        someObj.total = Number(totalStamp.value);
      }
    }
    if (available?.length) {
      const availableStamp = available.find(
        item => DateTimeParser(item.timestamp).format(DATE_FORMAT.MMM_DD_YYYY) === someObj.timestamp,
      );
      if (availableStamp?.value) {
        someObj.available = Number(availableStamp.value);
      }
    }
    finalResult.push(someObj);
    startDate.add(1, 'day');
  }
  return finalResult;
};
