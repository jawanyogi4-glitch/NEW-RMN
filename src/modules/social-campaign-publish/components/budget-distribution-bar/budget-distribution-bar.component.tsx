import { Tooltip } from 'shyftlabs-dsl';
import { carterColors, Typography } from 'carter-dsl';
import { FileSpreadsheet } from 'lucide-react';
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
  showLabels?: boolean;
  showLegend?: boolean;
};

export const BudgetDistributionBar: React.FC<BudgetDistributionProps> = ({
  data,
  total,
  showLabels = true,
  showLegend = true,
}) => {
  const calculatedTotal = total || data.reduce((sum, item) => sum + item.value, 0);
  if (!calculatedTotal) {
    return (
      <div className={styles.no_budget_container}>
        <FileSpreadsheet />
        <Typography variant="heading-medium">No budget to show yet</Typography>
        <Typography variant="body-default">
          Your budget breakdown will appear once your channels and ad items are set up.
        </Typography>
      </div>
    );
  }
  return (
    <div className={styles.wrapper}>
      <div className={styles.barContainer}>
        {data.map((item, index) => {
          return (
            <div
              key={`${item.label}-${index}`}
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
                      <Typography variant="body-medium" color="white">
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
            {data.map((item, index) => (
              <div key={`${item.label}-${index}`} className={styles.legendItem}>
                <div className={styles.legendColor} style={{ backgroundColor: item.color }} />
                <Typography variant="label-default" color={carterColors['text-secondary']}>
                  {item.label}
                </Typography>
              </div>
            ))}
          </div>
        )}
      </>
    </div>
  );
};
