import { Tooltip, Typography } from 'shyftlabs-dsl';
import { numericHelper } from '@/common/helpers';
import styles from './budget-distribution-bar.module.scss';

type BudgetItem = {
  label: string;
  color: string;
  value: number;
  amount: number;
};

type BudgetDistributionProps = {
  data: BudgetItem[];
  total?: number;
  currency?: boolean;
  showLabels?: boolean;
  showLegend?: boolean;
};

export const BudgetDistributionBar: React.FC<BudgetDistributionProps> = ({
  data,
  total,
  currency = true,
  showLabels = true,
  showLegend = true,
}) => {
  const calculatedTotal = total || data.reduce((sum, item) => sum + item.value, 0);

  if (!calculatedTotal) {
    return (
      <Typography variant="caption-regular" textAlign="center">
        There was some error calculating total budget
      </Typography>
    );
  }
  return (
    <div className={styles.wrapper}>
      <div className={styles.barContainer}>
        {data.map((item, _index) => {
          return (
            <div
              key={item.label}
              className={styles.segment}
              style={{
                width: `${item.value}%`,
                backgroundColor: item.color,
              }}
            >
              <Tooltip title={`${item.label}:$${item.amount}`}>
                <div className={styles.content}>
                  {showLabels && (
                    <div className={styles.label}>
                      <Typography variant="body-bold" color="white">
                        {numericHelper(item.amount, {
                          shorten: true,
                          trimTo: 1,
                          append: '$',
                          appendPosition: 'start',
                        })}{' '}
                        ({item.value}%)
                      </Typography>
                    </div>
                  )}
                </div>
              </Tooltip>
            </div>
          );
        })}
      </div>

      <>
        {showLegend && (
          <div className={styles.legend}>
            {data.map(item => (
              <div key={item.label} className={styles.legendItem}>
                <div className={styles.legendColor} style={{ backgroundColor: item.color }} />
                <Typography variant="body-medium" color="black">
                  {item.label}
                </Typography>
              </div>
            ))}
          </div>
        )}
        <div className={styles.totalBudget}>
          <Typography variant="body-bold" color="black">
            Total Budget{' '}
            {currency
              ? numericHelper(calculatedTotal, { shorten: true, trimTo: 1, append: 'M', appendPosition: 'end' })
              : calculatedTotal}
          </Typography>
        </div>
      </>
    </div>
  );
};
