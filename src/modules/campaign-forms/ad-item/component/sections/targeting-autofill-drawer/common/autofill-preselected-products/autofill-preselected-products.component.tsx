import { CarterAccordion, carterColors, SearchInput, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { usePreSelectedProductListForAdItem } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-auto-targeting.helper';
import { AdItemFormInput } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-types';
import AutofillProductList from '../autofill-product-list/autofill-product-list.component';
import styles from './autofill-preselected-products.module.scss';

interface IAutoFillPreSelectedProducts {
  adItemId: string;
}

const AutoFillPreSelectedProducts: React.FC<IAutoFillPreSelectedProducts> = props => {
  const { adItemId } = props;

  const { values } = useFormikContext<AdItemFormInput>();

  const {
    isLoading,
    list: productList,
    pagination: { totalCount },
    handleSearch: handleProductSearch,
    handleScroll: handleListScroll,
  } = usePreSelectedProductListForAdItem({
    adItemId,
    advertiserIds: values.advertiserId ? [values.advertiserId] : undefined,
  });

  return (
    <CarterAccordion
      variant="secondary"
      backgroundColor={carterColors['brand-100']}
      hoverColor={carterColors['brand-100']}
      contentPadding={0}
      themeProps={{ container: { className: styles.container, classes: { region: styles.region } } }}
      defaultOpen={true}
      title={
        <Typography horizontalPadding="24px" variant="body-semibold" color={carterColors['text-900']}>
          Pre-selected Products
        </Typography>
      }
    >
      <div className={styles.body_container}>
        <SearchInput onSearch={handleProductSearch} placeholder="Search Added Products" />
        <AutofillProductList
          loading={isLoading}
          handleScroll={handleListScroll}
          tableTitle={`Products Pre-Selected: ${isLoading ? '...' : totalCount || 0}`}
          products={productList ?? []}
          fallback={
            <NoDataPlaceholder className={styles.no_data_placeholder} title="No Products Found" description="" />
          }
        />
      </div>
    </CarterAccordion>
  );
};

export default AutoFillPreSelectedProducts;
