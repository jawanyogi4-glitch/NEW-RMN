import { ProductMapping } from 'types';
import { carterColors, Chip, Typography } from 'shyftlabs-dsl';
import styles from './product-card-compact.module.scss';

interface IProductCardCompact extends ProductMapping {
  variant?: 'danger' | 'success' | 'regular';
}

const ProductCardCompact: React.FC<IProductCardCompact> = props => {
  const { variant = 'regular', thumbnail, name, advertiserName, partNumber, primarySkuId, outOfStockFlag } = props;
  return (
    <div className={styles.container} data-variant={variant}>
      <img className={styles.thumbnail} src={thumbnail as string} alt="name" />
      <div className={styles.info_section}>
        <Typography variant="body-medium">Product ID: {partNumber}</Typography>
        <Typography variant="body-medium" color={carterColors['text-900']}>
          SKU ID: {primarySkuId || '--'}
        </Typography>
        <Typography variant="body-regular" color={carterColors['text-900']}>
          <strong>{name}</strong> {`\t${advertiserName ?? ''}`}
        </Typography>
        {!!outOfStockFlag && <Chip className={styles.danger_chip} label="Out Of Stock" />}
      </div>
    </div>
  );
};

export default ProductCardCompact;
