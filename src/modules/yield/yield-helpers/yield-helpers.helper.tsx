import { DailyMetric } from 'types';
import { carterColors, Chips, Typography } from 'shyftlabs-dsl';
import { numericHelper, toTitleCase } from '@/common/helpers';
import ROUTES from '@/common/routes';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import YieldListingComponent from '../components/yield-listing/yield-listing.component';
import styles from '../submodules/createYield/create-yield.module.scss';
import { YieldFormInput } from './yield.interface';

export const getYieldChartLines = [
  {
    dataKey: 'previousPeriod',
    color: carterColors['orange-700'],
    activeDot: { r: 8 },
  },
  {
    dataKey: 'currentPeriod',
    color: carterColors['light-blue'],
  },
];

export const YIELD_CHART_TOOLTIP_LABELS: Record<string, string> = {
  currentPeriod: 'Current Period',
  previousPeriod: 'Previous Period',
};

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
  values: { key: 'currentPeriod' | 'previousPeriod'; value: DailyMetric[] }[],
  getParsedDate: Function,
) => {
  const finalResult: any[] = [];
  const resMap: Map<string, DailyMetric[]> = new Map();

  if (values) {
    values.forEach(entry => {
      resMap.set(entry.key, entry.value);
    });
  }

  const currentPeriod = resMap.get('currentPeriod');
  const previousPeriod = resMap.get('previousPeriod');
  const mergedData = [...(previousPeriod ?? []), ...(currentPeriod ?? [])];

  const startDate = slot.startDate.clone();
  const endDate = slot.endDate.clone();
  const dayDiff = endDate.diff(startDate, 'days');
  const prevDate = startDate.clone().subtract(dayDiff + 1, 'days');

  while (startDate.isSameOrBefore(endDate)) {
    const currentDate = startDate.format(DATE_FORMAT.YYYYMMDD);
    const previousDate = prevDate.format(DATE_FORMAT.YYYYMMDD);
    const someObj: {
      currentPeriod: number | null;
      timestamp: string;
      previousPeriod: number | null;
    } = { currentPeriod: null, timestamp: getParsedDate(startDate), previousPeriod: null };

    mergedData.forEach(entry => {
      const entryDate = DateTimeParser(entry.timestamp).format(DATE_FORMAT.YYYYMMDD);
      if (entryDate === currentDate && entry.value != null) {
        someObj.currentPeriod = Number(entry.value);
      } else if (entryDate === previousDate && entry.value != null) {
        someObj.previousPeriod = Number(entry.value);
      }
    });

    finalResult.push(someObj);
    startDate.add(1, 'day');
    prevDate.add(1, 'day');
  }
  return finalResult;
};

export const getYieldSummaryYAxisDifference = (data: { currentPeriod: number; previousPeriod: number }[]) => {
  const combinedArray: number[] = [];

  data.forEach(item => {
    combinedArray.push(item.currentPeriod, item.previousPeriod);
  });

  combinedArray.filter(Boolean).sort((a, b) => a - b);

  const differences = [];
  for (let i = 1; i < combinedArray.length; i++) {
    differences.push(combinedArray[i] - combinedArray[i - 1]);
  }
  const dataMin = Math.min(...combinedArray);
  const dataMax = Math.max(...combinedArray);
  const difference = Math.max(...differences.filter(Boolean));
  const stepSize = Math.pow(10, Math.floor(Math.log10(difference))) || 0;
  const extraMinItem = Math.max(0, Math.floor(dataMin / stepSize) * stepSize - stepSize || 0);
  const extraMaxItem = Math.floor(dataMax / stepSize) * stepSize + stepSize || 1;
  return { extraMinItem, extraMaxItem };
};
