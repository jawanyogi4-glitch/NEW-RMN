import { useDeferredValue, useMemo, forwardRef } from 'react';
import useSWR from 'swr';
import { GetAdItemEstimateQuery } from 'types';
import { carterColors, CarterTabs, Typography, Tooltip } from 'shyftlabs-dsl';
import { Skeleton } from '@/lib/material-ui';
import { InfoIcon } from '@/lib/icons';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import AdItemService from '@/services/ad-item/ad-item.service';
import { AdItemFormInput } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-types';
import useAccount from '@/contexts/account/account-data.hook';
import {
  getAdItemEstimatesNote,
  getAdItemEstimatesPanelState,
} from '@/modules/campaign-forms/ad-item/helper/ad-item-form.helper';
import { AD_ITEM_ESTIMATE_PANEL_TOOLTIP } from '../../helpers/form-layout.helper';
import styles from './ad-item-estimates-panel.module.scss';

type EstimateRow = { label: string; min: string | number; max: string | number };

const mapAdItemEstimatesResponse = (response?: GetAdItemEstimateQuery): EstimateRow[] => {
  const estimate = response?.getAdItemEstimate;
  if (!estimate) {
    return [];
  }

  const rows: EstimateRow[] = [];
  if (estimate.impressions) {
    rows.push({
      label: 'Impressions',
      min: estimate.impressions.min,
      max: estimate.impressions.max,
    });
  }
  if (estimate.clicks) {
    rows.push({
      label: 'Clicks',
      min: estimate.clicks.min,
      max: estimate.clicks.max,
    });
  }
  if (estimate.reach) {
    rows.push({
      label: 'Reach',
      min: estimate.reach.min,
      max: estimate.reach.max,
    });
  }
  if (estimate.spend) {
    rows.push({
      label: 'Spend',
      min: estimate.spend.min,
      max: estimate.spend.max,
    });
  }
  return rows;
};

interface IAdItemEstimatesData {
  estimatesArr: EstimateRow[];
  estimatesNote?: string;
  isLoading?: boolean;
  warning?: string;
}

const AdItemEstimatesData: React.FC<IAdItemEstimatesData> = ({
  estimatesArr = [],
  estimatesNote = '',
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
                <NumericHelper
                  className={styles.numeric_value}
                  mode={item.label === 'Spend' ? 'currency' : 'none'}
                  value={item.min}
                  showTooltip
                />
                <span className={styles.separator}>-</span>
                <NumericHelper
                  className={styles.numeric_value}
                  mode={item.label === 'Spend' ? 'currency' : 'none'}
                  value={item.max}
                  showTooltip
                />
              </div>
            )}
          </div>
        ))}
      </div>
      {!!estimatesNote && (
        <Typography variant="body-regular" color={carterColors['text-700']}>
          {estimatesNote}
        </Typography>
      )}
    </div>
  );
};

interface IAdItemEstimatesPanel {
  adItemEstimateData: AdItemFormInput;
  stickyTop: number;
}

const AdItemEstimatesPanel = forwardRef<HTMLDivElement, IAdItemEstimatesPanel>(function AdItemEstimatesPanel(
  { adItemEstimateData, stickyTop },
  ref,
) {
  const adItemService = useMemo(() => new AdItemService(), []);
  const { timeZone } = useAccount();

  const panelState = getAdItemEstimatesPanelState(adItemEstimateData, timeZone);
  const { payload, warning } = useDeferredValue(panelState);

  const swrKey = payload && !warning ? { key: 'ad-item-estimates', estimatesPayload: payload } : null;

  const { data, isLoading, isValidating } = useSWR(
    swrKey,
    ({ estimatesPayload }) =>
      adItemService.getAdItemEstimates({ filter: estimatesPayload }, { silent: true }),
  );

  const estimatesArr = useMemo(() => {
    if (warning) {
      return [];
    }
    return mapAdItemEstimatesResponse(data);
  }, [data, warning]);

  const estimatesNote = useMemo(() => getAdItemEstimatesNote(adItemEstimateData), [adItemEstimateData]);

  return (
    <div ref={ref} className={styles.container} style={{ top: stickyTop }}>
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
              estimatesNote,
            },
          },
        ]}
      />
    </div>
  );
});

export default AdItemEstimatesPanel;
