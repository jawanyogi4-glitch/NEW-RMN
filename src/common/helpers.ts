import { NextRouter } from 'next/router';
import { ValidationError } from 'yup';
import { saveAs } from 'file-saver';
import {
  AdItem,
  Campaign,
  Creative,
  Maybe,
  UserType,
  UnifiedCampaign,
  UnifiedAdItem,
  UnifiedCreative,
  BackgroundJobStatusType,
} from 'types';
import { Moment } from 'moment';
import { deleteCookie, getCookie, OptionsType } from 'cookies-next';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import StorageService, { STORAGE_KEYS } from '@/services/storage/storage.service';
import { getStore } from '@/redux/store';
import environments from './environments';
import logger from './logger';
import { ACCOUNT_ID_COOKIE, COOKIES_KEYS } from './constants';

export const pxToCh = (valueRef: HTMLDivElement | null) => {
  if (valueRef) {
    const computedWidth = valueRef?.offsetWidth;
    const computedStyle = window.getComputedStyle(valueRef);
    const textSize = computedStyle.fontSize;
    const chWidth = parseFloat(textSize) * 0.5;
    return computedWidth / chWidth;
  }
};

export const stringToColor = (string: string) => {
  let hash = 0;
  let i;

  for (i = 0; i < string.length; i += 1) {
    hash = string.charCodeAt(i) + ((hash << 5) - hash);
  }

  let color = '#';

  for (i = 0; i < 3; i += 1) {
    const value = (hash >> (i * 8)) & 0xff;
    color += `00${value.toString(16)}`.slice(-2);
  }

  return color;
};

export const getLastActiveInfo = (timestamp: string, format: string = 'YYYY-MM-DDTHH:mm:ss') => {
  if (!timestamp) {
    return '-';
  }
  const currentTimestamp = DateTimeParser();
  const inputTimestamp = DateTimeParser(timestamp, format);
  const diffMins = Math.abs(currentTimestamp.diff(inputTimestamp, 'minutes'));
  const diffHrs = Math.abs(currentTimestamp.diff(inputTimestamp, 'hours'));
  const diffDays = Math.abs(currentTimestamp.diff(inputTimestamp, 'days'));
  const diffMonths = Math.abs(currentTimestamp.diff(inputTimestamp, 'months'));
  if (diffHrs < 1) {
    return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  }
  if (diffDays < 1) {
    return `${diffHrs} hour${diffHrs > 1 ? 's' : ''} ago`;
  }
  if (diffMonths < 1) {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  }
  return `${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`;
};

type TNumericConfig = {
  append?: '$' | string;
  defaultValue?: string;
  shorten?: boolean;
  trimTo?: number;
  includeZero?: boolean;
  forceTrim?: boolean;
  appendPosition?: 'start' | 'end';
};

const defaultNumericConfig: TNumericConfig = {
  appendPosition: 'start',
  defaultValue: '--',
  includeZero: false,
};

const formatWithDecimals = (num: number, decimals: number) => {
  const fixed = num.toFixed(decimals);
  return fixed.replace(/(\.\d*?)00+$/, '$1').replace(/\.$/, '');
};

export const formatNumberWithSuffix = (value: string | number, trimTo: number = 2) => {
  const numValue = Number(value);

  if (isNaN(numValue)) return '';
  let formattedString = '';
  const absValue = Math.abs(numValue);
  const suffixes = [
    { limit: 1e9, symbol: 'B' },
    { limit: 1e6, symbol: 'M' },
    { limit: 1e3, symbol: 'K' },
  ];

  const suffix = suffixes.find(s => absValue >= s.limit);
  if (suffix) {
    const shortNum = Number((numValue / suffix.limit).toFixed(trimTo));
    formattedString = `${formatWithDecimals(shortNum, trimTo)}${suffix.symbol}`;
  } else {
    formattedString = formatWithDecimals(numValue, trimTo);
  }
  return formattedString;
};

export const numericHelper = (value: number | string = '', config: TNumericConfig = defaultNumericConfig) => {
  if (isNaN(Number(value))) {
    return '--';
  }
  const allConfigs = { ...defaultNumericConfig, ...config };
  const { append, appendPosition, defaultValue, shorten, trimTo, includeZero, forceTrim } = allConfigs;
  if (!value && !includeZero) {
    return defaultValue ?? '--';
  }
  let formattedString = `${Intl.NumberFormat().format(Number(value))}`;
  if (shorten && Number(value) > 1e3) {
    formattedString = formatNumberWithSuffix(value, trimTo);
  }
  if (trimTo) {
    if (!shorten) {
      formattedString = `${parseFloat(
        Number(value)
          .toFixed(trimTo)
          .replace(/\.?0+$/, ''),
      )}`;
    } else if (shorten && Number(value) > 1e3 && forceTrim) {
      const shortenType = formattedString[formattedString.length - 1];
      formattedString = `${parseFloat(
        Number(formattedString.slice(0, -1))
          .toFixed(trimTo)
          .replace(/\.?0+$/, ''),
      )}${shortenType}`;
    }
  }
  if (append) {
    formattedString = appendPosition === 'start' ? `${append}${formattedString}` : `${formattedString}${append}`;
  }
  return formattedString;
};

export const getFiltersFromQuery = (
  paramKeys: {
    key: string;
    defaultValue?: string | number | boolean | Date;
    isMultiple?: boolean;
  }[],
  router: any,
) => {
  const output: any = {};
  if (!router.query) return {} as any;

  paramKeys.forEach(({ key, defaultValue, isMultiple }) => {
    if (typeof router.query?.[key] === 'string' && router.query?.[key].trim()) {
      output[key] = router.query?.[key];
      if (isMultiple) {
        output[key] = JSON.parse(decodeURIComponent(output[key]));
      }
    } else if (defaultValue) {
      output[key] = defaultValue;
    }
  });

  return output;
};

export const updateMultiQueryParam = (queries: { [key: string]: string | undefined }, router: NextRouter) => {
  if (!router) return;
  Object.entries(queries).forEach(([key, value]) => {
    if (!value) {
      delete router.query[key];
    } else {
      router.query[key] = value;
    }
  });
  router.push({ pathname: router.pathname, query: router.query });
};

export const onPaginationChange = (
  router: any,
  data: {
    pageNo?: number | string;
    pageSize?: number | string;
    by?: number | string;
    type?: number | string;
  },
) => {
  if (!router) return;
  const { pageNo, pageSize, by, type } = data;
  if (pageNo) router.query.pageNo = pageNo;
  if (pageSize) router.query.pageSize = pageSize;
  if (by) router.query.sortBy = by;
  if (type) router.query.sortType = type;
  router.push({ pathname: router.pathname, query: router.query });
};

export const updateQueryParamMultiple = (
  router: any,
  data: {
    [key: string]: string | number | boolean | null | undefined;
  },
) => {
  Object.entries(data).forEach(([key, value]) => {
    if (!value) {
      delete router.query[key];
    } else {
      router.query[key] = value;
    }
  });
  router.push({ pathname: router.pathname, query: router.query });
};

export const convertToTitleCase = (inputString: string) => {
  if (inputString && inputString !== null && inputString !== undefined) {
    const words = inputString.toString()?.split('_');

    const titleCaseWords: string[] = words.map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
    const titleCaseString: string = titleCaseWords.join(' ');

    return titleCaseString;
  } else {
    return `${inputString}`;
  }
};
export const cleanObject = (obj: Record<string, any> | any): Record<string, any> => JSON.parse(JSON.stringify(obj));

export const convertArrayToObject = (arr: []) => {
  const result: any = {};
  if (Array.isArray(arr) && arr.length)
    arr.forEach((element: any) => {
      result[element.permissionType] = element.accessLevel;
    });
  return result;
};

export const truncateString = (inputString: any, truncateTo: number = 30) => {
  if (inputString === undefined || inputString === null) return inputString;
  if (inputString?.length <= truncateTo) {
    return inputString;
  } else {
    return `${inputString?.slice(0, truncateTo)}...`;
  }
};

export const adSizeDisplay = (inputString: string) => {
  if (inputString === undefined || inputString === null || !inputString) return '--';
  return inputString.split('x').join(' x ');
};

export const toTitleCase = (str: string) => {
  if (str === undefined || str === null || !str || typeof str !== 'string') return '--';
  return str
    .toLowerCase()
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

/** Common ad/metric/currency tokens from DSP APIs — normalize mixed casing to uppercase. */
const MEDIA_PLAN_ABBREV_WORDS = new Set([
  'USD',
  'EUR',
  'GBP',
  'CAD',
  'AUD',
  'CHF',
  'JPY',
  'CNY',
  'INR',
  'NZD',
  'SEK',
  'NOK',
  'ROAS',
  'CPA',
  'CPC',
  'CPM',
  'CTR',
  'CPI',
  'CPCV',
  'VCPM',
  'VTR',
  'DSP',
  'ROI',
  'AOV',
  'CTV',
  'OOH',
  'DOOH',
  'URL',
  'TRAFFIC',
  'AWARENESS',
  'SALES',
  'REACH',
  'ENGAGEMENT',
  'APP_INSTALLS',
  'LINK_CLICKS',
  'VIDEO_VIEWS',
  'LEAD_GENERATION',
  'FACEBOOK',
  'INSTAGRAM',
  'MESSENGER',
  'MOBILE',
  'DESKTOP',
  'TABLET',
  'FEMALE',
  'MALE',
  'UNKNOWN',
  'YAHOO',
  'BANNER',
  'DISPLAY',
  'VIDEO',
  'NATIVE',
  'AUDIO',
  'OPENEXCHANGE',
  'DIRECT',
  'US',
  'UK',
  'EU',
]);

const titleCaseWord = (word: string): string => {
  if (!word) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
};

const splitCamelCaseSegments = (s: string): string[] => {
  const spaced = s.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/([a-z\d])([A-Z])/g, '$1 $2');
  return spaced.split(/\s+/).filter(Boolean);
};

const formatMediaPlanWord = (word: string): string => {
  if (!word) return word;
  const upper = word.toUpperCase();
  if (MEDIA_PLAN_ABBREV_WORDS.has(upper)) return upper;
  if (/^[A-Z0-9]{2,}$/.test(word) && /[A-Z]/.test(word)) return word;
  return titleCaseWord(word);
};

const formatMediaPlanInnerFragment = (fragment: string): string => {
  const trimmed = fragment.trim();
  if (!trimmed) return fragment;

  // Special case for iOS to prevent incorrect splitting
  if (trimmed.toLowerCase() === 'ios') return 'iOS';

  if (trimmed.includes('_')) {
    return trimmed
      .split('_')
      .map(w => formatMediaPlanWord(w))
      .join(' ');
  }

  if (/[a-z]/.test(trimmed) && /[A-Z]/.test(trimmed)) {
    return splitCamelCaseSegments(trimmed)
      .map(w => formatMediaPlanWord(w))
      .join(' ');
  }

  return formatMediaPlanWord(trimmed);
};

const shouldSkipMediaPlanStringFormatting = (s: string): boolean => {
  if (s.includes('://')) return true;
  if (/^[a-z]{2}_[A-Z]{2}$/i.test(s)) return true;
  if (/^[A-Za-z][A-Za-z0-9_]*(?:\/[A-Za-z][A-Za-z0-9_]*)+$/.test(s)) return true;
  return false;
};

/**
 * Formats DSP translation strings for the publish Media Plan: keeps abbreviations (USD, ROAS, …)
 * and API enum codes in capitals while title-casing normal words.
 */
export const formatMediaPlanDisplayString = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;

  if (shouldSkipMediaPlanStringFormatting(trimmed)) return trimmed;

  return trimmed
    .split(/\s+/)
    .map(token => {
      if (token.startsWith('(') && token.endsWith(')')) {
        const inner = token.slice(1, -1);
        return `(${formatMediaPlanInnerFragment(inner)})`;
      }
      return formatMediaPlanInnerFragment(token);
    })
    .join(' ');
};

/**
 * Drop-in replacement for media plan field display: handles null/object like legacy formatters.
 */
export const formatMediaPlanDisplayValue = (value: unknown): string => {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value !== 'string') return String(value);
  return formatMediaPlanDisplayString(value);
};

/** Placement carousel grouping: keep all-caps API tokens; otherwise sentence-case the first segment. */
export const formatMediaPlanPlacementGroupKey = (token: string): string => {
  const t = token.trim();
  if (!t) return 'Placement';
  if (/^[A-Z0-9]{2,}$/.test(t)) return t;
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
};

export const fundType = {
  debit: 'DEBIT',
  credit: 'CREDIT',
};

export const maxAllowedFileSize = (size: number) => {
  return size * 1024 * 1024;
};

export const parseFileName = (fileURLString: string = '') => {
  // Sanitize input to prevent XSS
  if (!fileURLString || typeof fileURLString !== 'string') {
    return '';
  }

  // HTML entity encode the input to prevent XSS
  const sanitizeHtml = (str: string): string => {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  };

  try {
    const url = new URL(fileURLString);
    let fileName = url.pathname.substring(1);
    if (fileName) {
      if (fileName.includes('Cohort/')) {
        fileName = fileName.replace('Cohort/', '');
      } else if (fileName.includes('IO/')) {
        fileName = fileName.replace('IO/', '');
      } else if (fileName.includes('AdItemTargeting/')) {
        fileName = fileName.replace('AdItemTargeting/', '');
      }
      const timeStampRegex = /-(\d{14})(\.[^.]+)$/;
      const match = fileName.match(timeStampRegex);
      if (match) {
        fileName = fileName.replace(timeStampRegex, '$2');
      }
      // Keep only the leaf filename; browsers may truncate folder-like names (e.g. "petco/...").
      fileName = fileName.split('/').pop() || fileName;
      return sanitizeHtml(decodeURI(fileName));
    }
  } catch (error) {
    logger.error(error);
    // If URL parsing fails, handle as a simple string
  }

  if (fileURLString.includes('?')) {
    fileURLString = fileURLString.split('?')[0];
  }

  const urlParts = fileURLString.split('/');
  const lastPart = urlParts[urlParts.length - 1];

  const dotIndex = lastPart.lastIndexOf('.');
  const filename = dotIndex !== -1 ? lastPart.slice(0, dotIndex) : lastPart;
  const extension = dotIndex !== -1 ? lastPart.slice(dotIndex + 1) : '';

  const decodedFileName = decodeURI(filename);
  const sanitizedFileName = sanitizeHtml(decodedFileName);

  return extension ? `${sanitizedFileName}.${extension}` : sanitizedFileName;
};

export const isValidAssetURL = (url: string = '') => url.startsWith('https://') || url.startsWith('http://');

export const getFirstWordAfterSlash = (path: string) => {
  const slashIndex = path.indexOf('/');
  if (slashIndex === -1 || slashIndex === path.length - 1) {
    return null;
  }

  const substringAfterSlash = path.substring(slashIndex + 1);
  const match = substringAfterSlash.match(/^\S+/);
  return match ? match[0] : null;
};

export const base64ToBytes = (base64: string): Uint8Array => {
  const binString: string = atob(base64);
  return Uint8Array.from(binString, char => char.charCodeAt(0));
};

export const bytesToBase64 = (bytes: any) => {
  const binString = String.fromCodePoint(...bytes);
  return btoa(binString);
};

type ImageValidators = {
  adSize?: string;
  aspectRatio?: string;
};

export const validateImageFromPicker = (image: File, validations: ImageValidators = {}) => {
  const { adSize } = validations;
  let { aspectRatio } = validations;
  if (adSize) {
    const [width, height] = adSize.toLowerCase().split('x');
    aspectRatio = Math.round(Number(width) / Number(height)).toFixed(2);
  }

  const aspectRatioValidation = new Promise(resolve => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(image);

    img.onload = function (this: any) {
      const { width, height } = this;
      const selectedAspectRatio = Math.round(Number(width) / Number(height)).toFixed(2);
      if (aspectRatio === selectedAspectRatio) {
        resolve(true);
      } else {
        resolve(false);
      }
    };
    img.src = objectUrl;
  });
  return aspectRatioValidation;
};

export const getBudgetConsumptionWarning = (item: any = {}): string | undefined => {
  const { adSpent, budgetSpent, totalBudget, name } = item ?? {};
  if (name && (adSpent || budgetSpent) && totalBudget) {
    const usagePercentage = ((adSpent || budgetSpent) * 100) / totalBudget;
    if (usagePercentage >= 80) {
      return `80% or more of the budget is consumed`;
    }
  }
  return undefined;
};

export const cookiesOptions: OptionsType = environments.ALLOW_INSECURE
  ? {}
  : {
      sameSite: 'strict',
      secure: true,
    };

export const getAccountId = (): string | undefined => {
  const accountIdFromCookie = getCookie(ACCOUNT_ID_COOKIE);
  if (typeof accountIdFromCookie === 'string' && accountIdFromCookie) {
    return accountIdFromCookie;
  }

  return getStore()?.getState()?.common?.user?.accountId ?? undefined;
};

export const getSpendPortion = ({ total, value }: { total: string | number; value: number }) => {
  if (total === undefined || total === null) {
    return 0;
  } else {
    return ((value * 100) / Number(total) || 0).toFixed(2);
  }
};

export const getFileExtension = (fileName: string): string | undefined => {
  const ext = fileName?.match(/\.([^.]+)$/)?.[1];
  return ext;
};

export const getMediaFileValidations = (
  selectedFile: File,
  validations: { maxFileSize?: number; acceptedExtensions?: string[] },
) => {
  const { maxFileSize, acceptedExtensions } = validations;
  if (maxFileSize) {
    const fileSizeKiloBytes = selectedFile.size / 1024;
    if (fileSizeKiloBytes > maxFileSize) {
      return {
        title: 'Media too large',
        message: `The media you have selected is too large. Media file should be less than ${Math.round(
          maxFileSize / 1024,
        )} MB. Please upload another media to continue.`,
        isRequired: true,
      };
    }
  }
  if (acceptedExtensions) {
    const fileExtension = getFileExtension(selectedFile.name);
    if (!acceptedExtensions.includes(fileExtension as string)) {
      return {
        title: 'Media Type Mismatch',
        message: `The media you have selected doesn't match with the acceptance criteria. Media should be one of ${acceptedExtensions.join(
          ', ',
        )}. Are you sure you want to continue ?`,
      };
    }
  }
  return undefined;
};

export const mediaSizeFromBytes = (bytes: number, decimals = 2) => {
  if (!+bytes) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

export const getCompletedRemainingDays = (input: { startDate: any; endDate: any }) => {
  if (input.startDate && input.endDate) {
    const today = DateTimeParser();
    const startDate = DateTimeParser(input.startDate);
    const endDate = DateTimeParser(input.endDate);
    const difference = Math.max(Math.ceil(endDate.diff(startDate, 'hours') / 24), 1);

    const daysCompleted = today.isBefore(endDate) ? today.diff(startDate, 'days') : difference;
    return {
      difference,
      completed: daysCompleted,
      diffType: 'days',
    };
  }
  return {
    difference: 0,
    completed: 0,
    diffType: 'days',
  };
};

export const getChronJobStatusLabel = (status: BackgroundJobStatusType) => {
  if (status === BackgroundJobStatusType.Todo) {
    return 'Processing';
  }
  return status;
};

export type TriggerDownloadByURLOptions = {
  fileName?: string;
};

function normalizeTriggerDownloadOptions(
  fileNameOrOptions?: string | TriggerDownloadByURLOptions,
): TriggerDownloadByURLOptions {
  if (fileNameOrOptions === undefined) {
    return {};
  }
  if (typeof fileNameOrOptions === 'string') {
    return { fileName: fileNameOrOptions };
  }
  return fileNameOrOptions;
}

const downloadFromUrl = async (url: string, filename: string): Promise<void> => {
  const appBase = (getAppBaseUrl() || '').replace(/\/$/, '');
  const res = await fetch(`${appBase}/api/download-file`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileUrl: url, fileName: filename }),
  });

  if (!res.ok) {
    throw new Error('Download failed. Please try again.');
  }

  const blob = await res.blob();
  const contentDisposition = res.headers.get('content-disposition');
  const downloadedName = contentDisposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)?.[1];
  saveAs(blob, decodeURIComponent(downloadedName || filename));
};

/** Triggers a browser download with `file-saver`. */
export const triggerDownloadByURL = async (
  url: string,
  fileNameOrOptions?: string | TriggerDownloadByURLOptions,
): Promise<void> => {
  const options = normalizeTriggerDownloadOptions(fileNameOrOptions);

  if (!url) {
    throw new Error('Download URL is required');
  }

  const fileName = options.fileName || parseFileName(url);
  const isHttpUrl = /^https?:\/\//i.test(url);

  if (isHttpUrl) {
    await downloadFromUrl(url, fileName || 'download');
    return;
  }

  saveAs(url, fileName);
};

/** Opens a URL in a new tab via a temporary anchor element (avoids `window.open`). */
export const openUrlInNewTab = (url: string): void => {
  if (!url) {
    return;
  }

  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const clearLocalStorage = () => {
  const storageService = new StorageService();
  Object.keys(STORAGE_KEYS).forEach(value => storageService.removeStorage(value as keyof typeof STORAGE_KEYS));
  COOKIES_KEYS.forEach(item => deleteCookie(item));
};

export const transformYupErrorsIntoObject = (errors: ValidationError): Record<string, string> => {
  const validationErrors: Record<string, string> = {};

  errors.inner.forEach((error: any) => {
    if (error.path !== undefined) {
      validationErrors[error.path] = error.errors[0];
    }
  });

  return validationErrors;
};

export const isDeepEqual = (obj1: any, obj2: any): boolean => {
  // Check if both arguments are the same object or both are strictly equal
  if (obj1 === obj2) return true;

  // Check if both are objects (and not null)
  if (typeof obj1 !== 'object' || obj1 === null || typeof obj2 !== 'object' || obj2 === null) {
    return false;
  }

  // Get keys of both objects
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);

  // Check if the number of keys is the same
  if (keys1.length !== keys2.length) return false;

  // Sort keys to ensure the order doesn't affect equality check
  keys1.sort();
  keys2.sort();

  // Compare keys
  for (let i = 0; i < keys1.length; i++) {
    if (keys1[i] !== keys2[i]) return false;

    const value1 = obj1[keys1[i]];
    const value2 = obj2[keys2[i]];

    // Check if value is an array
    if (Array.isArray(value1) && Array.isArray(value2)) {
      // Sort arrays before comparing
      if (!isDeepEqual(sortArray(value1), sortArray(value2))) return false;
    }
    // Check if value is an object
    else if (typeof value1 === 'object' && typeof value2 === 'object') {
      if (!isDeepEqual(value1, value2)) return false;
    }
    // Direct comparison for strings and numbers
    else if (value1 !== value2) {
      return false;
    }
  }

  return true;
};

const sortArray = (arr: any[]): any[] => {
  return arr.slice().sort((a, b) => {
    if (Array.isArray(a) && Array.isArray(b)) {
      return isDeepEqual(a, b) ? 0 : a.length - b.length;
    }
    return a > b ? 1 : a < b ? -1 : 0;
  });
};

export const windowRedirection = (redirectUrl?: string) => {
  if (typeof window !== 'undefined' && redirectUrl) {
    try {
      // Validate and sanitize the redirect URL to prevent information leakage
      const fullUrl = `${environments.APP_BASE_URL}${environments.BASE_PATH}/${redirectUrl}`;
      const validatedUrl = validateAndSanitizeUrl(fullUrl, true); // Allow internal URLs for redirection
      window.location.replace(validatedUrl);
    } catch (error) {
      console.error('Invalid redirect URL:', error);
      // Fallback to a safe default
      const safeUrl = `${environments.APP_BASE_URL}${environments.BASE_PATH}/dashboard`;
      window.location.replace(safeUrl);
    }
  }
};

type TIsDateRangeAllowedOptions = {
  startDate: DateTimeType;
  endDate: DateTimeType;
  maxAllowedRange?: number;
};

export const isDateRangeAllowed = (options: TIsDateRangeAllowedOptions): boolean => {
  const { startDate, endDate, maxAllowedRange = 365 } = options;
  if (!startDate || !endDate) {
    return true;
  }
  return endDate.diff(startDate, 'days') <= maxAllowedRange;
};

export const isCampaignActionAllowed = (data: Campaign | AdItem | Creative, isAdvertiser?: boolean) =>
  !isAdvertiser || data?.ownerRoleType === UserType.Advertiser;

type UnitConfig = {
  get: keyof Pick<Moment, 'seconds' | 'minutes' | 'hours'>;
  round: number;
  reset: string[];
};

export const isOffsiteCampaignActionAllowed = (
  data: UnifiedCampaign | UnifiedAdItem | UnifiedCreative,
  isAdvertiser?: boolean,
) => !isAdvertiser;

type Units = {
  [key in 'minute' | 'hour' | 'day']: UnitConfig;
};

export const roundToUnit = (
  date: Moment | string,
  timezone: string,
  format: string,
  unit: 'minute' | 'hour' | 'day',
): string => {
  const momentDate = DateTimeParser.tz(date, timezone);

  const units: Units = {
    minute: { get: 'seconds', round: 30, reset: ['milliseconds'] },
    hour: { get: 'minutes', round: 30, reset: ['milliseconds', 'seconds'] },
    day: { get: 'hours', round: 12, reset: ['milliseconds', 'seconds', 'minutes'] },
  };

  const unitConfig = units[unit];
  // Now TypeScript knows this is a valid method name
  const value = momentDate[unitConfig.get]();

  if (value >= unitConfig.round) {
    momentDate.add(1, unit).startOf(unit);
  } else {
    momentDate.startOf(unit);
  }

  return momentDate.format(format);
};

export const isLastSecond = (timestamp: Maybe<string> | DateTimeType): boolean => {
  let date: Date;

  if (DateTimeParser.isMoment(timestamp)) {
    date = timestamp.toDate();
  } else {
    date = new Date(timestamp as string | number | Date);
  }

  if (isNaN(date.getTime())) {
    return false;
  }

  const seconds: number = date.getUTCSeconds();
  const milliseconds: number = date.getUTCMilliseconds();
  return seconds === 59 && milliseconds >= 0 && milliseconds <= 999;
};

export const formatNumber = (value: any) => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export const formatCurrency = (amount?: number) => {
  if (amount === null || amount === undefined) {
    return '--';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 5,
  }).format(amount);
};

export const getPercentageDifference = (oldValue: number, newValue: number): number => {
  const difference = newValue - oldValue;
  const percentageChange = (difference / oldValue) * 100;
  return Math.round(percentageChange * 100) / 100;
};

export const getAppBaseUrl = (): string => {
  if (environments.BASE_PATH) {
    return `${environments.APP_BASE_URL}${environments.BASE_PATH}`;
  }
  return environments.APP_BASE_URL;
};

export const sortArrayV2 = <T>(array: T[], key?: keyof T | string): T[] => {
  if (!Array.isArray(array) || array.length === 0) {
    return [];
  }

  const sortedArray = [...array].sort((a, b) => {
    const valA = key ? (a as any)[key] : a;
    const valB = key ? (b as any)[key] : b;

    if (valA == null && valB == null) return 0;
    if (valA == null) return 1;
    if (valB == null) return -1;

    if (typeof valA === 'string' && typeof valB === 'string') {
      return valA.localeCompare(valB);
    }

    if (typeof valA === 'number' && typeof valB === 'number') {
      return valA - valB;
    }

    return 0;
  });

  return sortedArray;
};

// URL validation utilities for security
export const isValidUrl = (url: string): boolean => {
  if (!url || typeof url !== 'string') return false;

  // Allow relative URLs that start with /
  if (url.startsWith('/')) {
    return true;
  }

  try {
    // Check for absolute URL
    const parsed = new URL(url, getAppBaseUrl());

    const isAbsolute = !!parsed.host;
    return isAbsolute && ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
};

export const isInternalUrl = (url: string): boolean => {
  // Relative URLs are considered internal
  if (url.startsWith('/')) {
    return true;
  }

  try {
    const parsedUrl = new URL(url);
    const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

    // Check if URL is relative or same origin
    if (!parsedUrl.hostname || parsedUrl.hostname === currentHost) {
      return true;
    }

    // Check for localhost and internal IPs
    const internalHosts = ['localhost', '127.0.0.1', '0.0.0.0', '::1'];

    return (
      internalHosts.includes(parsedUrl.hostname) ||
      parsedUrl.hostname.startsWith('192.168.') ||
      parsedUrl.hostname.startsWith('10.') ||
      parsedUrl.hostname.startsWith('172.')
    );
  } catch {
    return false;
  }
};

export const sanitizeUrl = (url: string): string => {
  if (!url || typeof url !== 'string') {
    return '';
  }

  // Remove any potential script tags or dangerous protocols
  const sanitized = url
    .replace(/javascript:/gi, '')
    .replace(/data:/gi, '')
    .replace(/vbscript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();

  return sanitized;
};

export const validateAndSanitizeUrl = (url: string, allowInternal: boolean = false): string => {
  const sanitized = sanitizeUrl(url);

  if (!isValidUrl(sanitized)) {
    throw new Error('Invalid URL format');
  }

  if (!allowInternal && isInternalUrl(sanitized)) {
    throw new Error('Internal URLs not allowed');
  }

  return sanitized;
};

/**
 * Compare two semantic versions (e.g., "v2.45.1", "v1.0.0")
 * @param version1 - First version to compare
 * @param version2 - Second version to compare
 * @returns 1 if version1 > version2, -1 if version1 < version2, 0 if equal
 */
export const compareVersions = (version1: string, version2: string): number => {
  // Remove 'v' prefix if present and split by dots
  const v1Parts = version1.replace(/^v/, '').split('.').map(Number);
  const v2Parts = version2.replace(/^v/, '').split('.').map(Number);

  // Pad arrays to same length with zeros
  const maxLength = Math.max(v1Parts.length, v2Parts.length);
  while (v1Parts.length < maxLength) v1Parts.push(0);
  while (v2Parts.length < maxLength) v2Parts.push(0);

  // Compare each part
  for (let i = 0; i < maxLength; i++) {
    if (v1Parts[i] > v2Parts[i]) return 1;
    if (v1Parts[i] < v2Parts[i]) return -1;
  }

  return 0;
};

/**
 * Check if version1 is greater than version2
 * @param version1 - First version
 * @param version2 - Second version
 * @returns true if version1 > version2
 */
export const isVersionGreater = (version1: string, version2: Maybe<string> = ''): boolean => {
  return compareVersions(version1, version2 ?? '') > 0;
};

const ENTITY_NAMES = {
  'ad-item': 'ad item',
  creative: 'creative',
} as const;

export const getToggleInfo = (showInfoFor: 'ad-item' | 'creative') => {
  const entity = ENTITY_NAMES[showInfoFor];
  return {
    toggleOnText: `The ${entity} will run only in the selected category.`,
    toggleOffText: `The ${entity} will run in the selected category and all of its child categories.`,
  };
};

export const BASE_PAGINATION_MODEL = {
  page: 1,
  pageSize: 20,
};

export const BASE_PAGINATION = {
  ...BASE_PAGINATION_MODEL,
  filters: {},
  sort: '',
};

export const stripParentheticalDetails = (name: string): string => name.replace(/\s*\([^)]*\)/g, '').trim();
