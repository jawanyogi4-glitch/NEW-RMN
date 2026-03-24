import { Tooltip } from 'shyftlabs-dsl';
import { Maybe } from 'types';
import { formatNumberWithSuffix } from '@/common/helpers';

type TConfig = {
  trimTo: number;
};

interface INumericHelper {
  value?: Maybe<string | number>;
  className?: string;
  fallback?: string;
  mode?: 'currency' | 'percentage' | 'none';
  config?: TConfig;
  showTooltip?: boolean;
}

const defaultConfig: TConfig = {
  trimTo: 2,
};

const convertNumber = (value: string | number, config = defaultConfig) => {
  const allConfigs = { ...defaultConfig, ...config };
  const { trimTo } = allConfigs;
  return formatNumberWithSuffix(value, trimTo);
};

const appendUnit = (value: string, mode: 'currency' | 'percentage' | 'none') => {
  if (mode === 'currency') {
    return `$${value}`;
  }
  if (mode === 'percentage') {
    return `${value}%`;
  }
  return `${value}`;
};

const getTooltipNumericString = (value: string | number, trimTo: number): string => {
  const n = Number(value);
  if (isNaN(n)) return String(value);
  const str = n.toString();
  const decimalIndex = str.indexOf('.');
  const actualDecimals = decimalIndex === -1 ? 0 : str.length - decimalIndex - 1;
  const decimals =
    actualDecimals === 0 ? 0 : Math.min(Math.max(trimTo, actualDecimals), 6);
  return decimals === 0 ? String(Math.round(n)) : n.toFixed(decimals);
};

const NumericHelper: React.FC<INumericHelper> = props => {
  const {
    value,
    className = '',
    fallback = '--',
    config = defaultConfig,
    mode = 'currency',
    showTooltip = false,
  } = props;

  // Only use fallback for null or undefined, not for 0
  if (value === null || value === undefined || isNaN(Number(value))) {
    return <span className={className}>{fallback}</span>;
  }
  const trimTo = config?.trimTo ?? defaultConfig.trimTo;
  const tooltipText = showTooltip ? getTooltipNumericString(value, trimTo) : '';
  return (
    <Tooltip title={tooltipText ? appendUnit(tooltipText, mode) : undefined}>
      <span className={className}>{appendUnit(convertNumber(value, config), mode)}</span>
    </Tooltip>
  );
};

export default NumericHelper;
