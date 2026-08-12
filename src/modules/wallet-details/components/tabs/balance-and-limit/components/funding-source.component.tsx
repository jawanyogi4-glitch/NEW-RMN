import { Badge, Typography, carterColors } from 'carter-dsl';
import { WalletFundingSource, WalletPaymentMethod } from 'types';
import { toTitleCase } from '@/common/helpers';
import styles from '../balance-and-limit.module.scss';

type FundingSourceProps = {
  fundingSource: WalletFundingSource;
  paymentMethod: WalletPaymentMethod;
};

const FundingSource = ({ fundingSource, paymentMethod }: FundingSourceProps) => {
  const isCreditCard = paymentMethod === WalletPaymentMethod.CreditCard;
  return (
    <div className={`${styles.card} ${styles.funding_card}`}>
      <Typography variant="heading-medium" color={carterColors['brand-800']}>
        Funding Source
      </Typography>
      <div className={styles.funding_rows}>
        <div className={styles.funding_row}>
          <Typography variant="label-default" color={carterColors['text-tertiary']}>
            Payment Method
          </Typography>
          <Badge status="brand" emphasis="subtle" size="small">
            {toTitleCase(fundingSource.paymentMethod ?? '')}
          </Badge>
        </div>
        <div className={styles.funding_row}>
          <Typography variant="label-default" color={carterColors['text-tertiary']}>
            {isCreditCard ? `Last 4 digits of Credit Card` : `IO Contract number`}
          </Typography>
          <Typography variant="body-strong" color={carterColors['brand-800']}>
            {isCreditCard ? `•••• ${fundingSource.fundingSource}` : fundingSource.fundingSource}
          </Typography>
        </div>
      </div>
    </div>
  );
};

export default FundingSource;
