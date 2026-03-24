import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { Product } from 'types';
import { CircularProgress } from '@/lib/material-ui';
import { Trash2Icon } from '@/lib/icons';
import ProductCard from '@/components/product-card/product-card.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import styles from './autofill-product-list.module.scss';

interface IAutofillProductList {
  loading?: boolean;
  products: Array<Product>;
  removable?: boolean;
  tableTitle?: string;
  fallback?: React.ReactNode;
  onProductRemove?: (item: Product) => void;
  handleScroll?: () => void;
}

const AutofillProductList: React.FC<IAutofillProductList> = props => {
  const { loading, products, removable, tableTitle, fallback = null, handleScroll, onProductRemove } = props;

  const handleListScroll = (event: React.UIEvent<HTMLDivElement>) => {
    if (loading) return;

    const el = event.currentTarget;
    const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 80; // 80px threshold

    if (nearBottom && handleScroll) {
      handleScroll();
    }
  };

  return (
    <div className={styles.container}>
      {!!tableTitle && (
        <div className={styles.header_title_container}>
          <Typography variant="body-medium" color={carterColors['text-600']}>
            {tableTitle}
          </Typography>
        </div>
      )}
      {products.length || loading ? (
        <div className={styles.table_container} onScroll={handleListScroll}>
          <div className={styles.header_container}>
            <div className={styles.row_container}>
              <div className={styles.cell}>
                <Typography fontWeight="Semibold">Name</Typography>
              </div>
              <div className={styles.cell}>
                <Typography fontWeight="Semibold">Price</Typography>
              </div>
              {removable && (
                <div className={styles.cell}>
                  <Typography fontWeight="Semibold">Remove</Typography>
                </div>
              )}
            </div>
          </div>
          <div className={styles.body_container}>
            {products.map(item => (
              <div className={styles.row_container}>
                <div className={styles.cell}>
                  <ProductCard product={item} />
                </div>
                <div className={styles.cell}>
                  <NumericHelper value={item.maxPrice} className={styles.price} showTooltip />
                </div>
                {removable && (
                  <div className={styles.cell}>
                    <Button
                      variant="danger"
                      icon={<Trash2Icon />}
                      onClick={() => {
                        if (onProductRemove) {
                          onProductRemove(item);
                        }
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className={styles.loader_container}>
                <CircularProgress size={18} sx={{ color: carterColors['brand-600'] }} />
              </div>
            )}
          </div>
        </div>
      ) : (
        fallback
      )}
    </div>
  );
};

export default AutofillProductList;
