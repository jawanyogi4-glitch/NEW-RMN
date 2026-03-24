import { carterColors, Typography } from 'shyftlabs-dsl';
import styles from '../../styles/ad-item-drawer.module.scss';

interface IBudgetBiddingFieldsProps {
  budgetBiddingFields: any[];
}

const BudgetBiddingTab = ({ budgetBiddingFields }: IBudgetBiddingFieldsProps) => (
  <div className={styles.budget_tab}>
    <div className={styles.heading}>
      <Typography variant="body-large-semibold">Budget & Bidding</Typography>
    </div>
    <div className={styles.info_grid}>
      {budgetBiddingFields.map(field => (
        <div key={field.key} className={styles.info_item}>
          <Typography variant="body-medium" color={carterColors['text-600']} fontSize="sm">
            {field.label}
          </Typography>
          {field.value}
        </div>
      ))}
    </div>
  </div>
);

export default BudgetBiddingTab;
