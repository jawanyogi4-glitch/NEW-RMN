import { Product } from 'types';
import { Button, carterColors, Chip, Typography } from 'shyftlabs-dsl';
import { CloseIcon, ImageIcon } from '@/lib/icons';
import styles from './product-card.module.scss';

interface IProductCard {
  product: Product;
  onRemove?: (item: Product) => void;
}

const ProductCard: React.FC<IProductCard> = props => {
  const { product, onRemove } = props;
  return (
    <div className={styles.container}>
      {product.thumbnail ? <img src={product.thumbnail} alt={product.name} /> : <ImageIcon size={64} />}
      <div className={styles.info_container}>
        <Typography fontWeight="Medium" color={carterColors['links-blue']}>
          Product ID: {product.partNumber}
        </Typography>
        <Typography color={carterColors['text-900']}>
          <strong>{product.name}</strong>
          {`\t${product.advertiserName ?? ''}`}
        </Typography>
        {!!product.primarySkuId && <Typography>{`SKU ID: ${product.primarySkuId}`}</Typography>}
        {product.outOfStockFlag && <Chip className={styles.danger_chip} label="Out Of Stock" />}
      </div>
      {onRemove && <Button onClick={() => onRemove(product)} icon={<CloseIcon />} variant="danger" size="small" />}
    </div>
  );
};

export default ProductCard;
