import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { carterColors, CarterTabs, Typography, Tooltip } from 'shyftlabs-dsl';
import { Skeleton } from '@/lib/material-ui';
import { InfoIcon } from '@/lib/icons';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import AdItemService from '@/services/ad-item/ad-item.service';
import { AdItemFormInput } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-types';
import useAccount from '@/contexts/account/account-data.hook';
import { getAdItemEstimatesPanelState } from '@/modules/campaign-forms/ad-item/helper/ad-item-form.helper';
import { AD_ITEM_ESTIMATE_PANEL_TOOLTIP, getStickyTopPositionForFormLayout } from '../../helpers/form-layout.helper';
import styles from './ad-item-estimates-panel.module.scss';

interface IAdItemEstimatesData {
  estimatesArr: Array<{ label: string; min: string | number; max: string | number }>;
  totalBudget?: string | number;
  isLoading?: boolean;
  warning?: string;
}

const AdItemEstimatesData: React.FC<IAdItemEstimatesData> = ({
  estimatesArr = [],
  totalBudget = 0,
  isLoading = false,
  warning,
}) => {
  if (!estimatesArr.length) {
    return (
      <div className={styles.empty_estimates_container}>
        {isLoading ? (
          <Skeleton width="100%" />
        ) : (
          <Typography
            textAlign="center"
            variant="caption-regular"
            color={warning ? carterColors['red-500'] : carterColors['text-700']}
          >
            {warning ?? 'Something went wrong while fetching estimates'}
          </Typography>
        )}
      </div>
    );
  }

  return (
    <div className={styles.estimates_container}>
      <div className={styles.estimates_data}>
        {estimatesArr.map(item => (
          <div className={styles.entity} key={item.label}>
            <Typography variant="body-medium" color={carterColors['text-500']}>
              {item.label}
            </Typography>
            {isLoading ? (
              <Skeleton width={60} />
            ) : (
              <div className={styles.range_value}>
                <NumericHelper className={styles.numeric_value} mode="none" value={item.min} showTooltip />
                -
                <NumericHelper className={styles.numeric_value} mode="none" value={item.max} showTooltip />
              </div>
            )}
          </div>
        ))}
      </div>
      <Typography
        variant="body-regular"
        color={carterColors['text-700']}
      >{`Estimates are based on your lifetime budget of $${totalBudget}`}</Typography>
    </div>
  );
};

interface IAdItemEstimatesPanel {
  adItemEstimateData: AdItemFormInput;
  hasStepsAbove?: boolean;
}

const AdItemEstimatesPanel: React.FC<IAdItemEstimatesPanel> = ({ adItemEstimateData, hasStepsAbove }) => {
  const adItemService = useMemo(() => new AdItemService(), []);
  const { timeZone } = useAccount();
  const [estimatesArr, setEstimatesArr] = useState<
    Array<{ label: string; min: string | number; max: string | number }>
  >([]);

  const panelState = getAdItemEstimatesPanelState(adItemEstimateData, timeZone);
  const { payload, warning } = useDeferredValue(panelState);

  useEffect(() => {
    if (warning) {
      setEstimatesArr([]);
    }
  }, [warning]);

  const { isLoading, isValidating } = useSWR(
    payload ? { key: 'ad-item-estimates', estimatesPayload: payload, warning } : null,
    payload => adItemService.getAdItemEstimates({ filter: payload.estimatesPayload }, { silent: true }),
    {
      onSuccess: response => {
        const arr = [];
        if (warning) {
          return;
        }
        if (response?.getAdItemEstimate?.impressions) {
          arr.push({
            label: 'Impressions',
            min: response?.getAdItemEstimate?.impressions?.min,
            max: response?.getAdItemEstimate?.impressions?.max,
          });
        }
        if (response?.getAdItemEstimate?.clicks) {
          arr.push({
            label: 'Clicks',
            min: response?.getAdItemEstimate?.clicks?.min,
            max: response?.getAdItemEstimate?.clicks?.max,
          });
        }
        if (response?.getAdItemEstimate?.reach) {
          arr.push({
            label: 'Reach',
            min: response?.getAdItemEstimate?.reach?.min,
            max: response?.getAdItemEstimate?.reach?.max,
          });
        }
        setEstimatesArr(arr);
      },
    },
  );

  return (
    <div
      className={styles.container}
      style={{ top: getStickyTopPositionForFormLayout({ positionFor: 'estimates', hasMultiSteps: hasStepsAbove }) }}
    >
      <div className={styles.header_container}>
        <Typography fontWeight="Semibold">Ad Item Estimates</Typography>
        <Tooltip title={AD_ITEM_ESTIMATE_PANEL_TOOLTIP}>
          <InfoIcon size={16} color={carterColors['text-800']} />
        </Tooltip>
      </div>
      <CarterTabs
        variant="off-white"
        noPadding
        tabs={[
          {
            title: 'Lifetime',
            component: AdItemEstimatesData,
            additionalData: {
              estimatesArr,
              isLoading: isLoading || isValidating,
              warning,
              totalBudget: adItemEstimateData?.totalBudget,
            },
          },
        ]}
      />
    </div>
  );
};

export default AdItemEstimatesPanel;
