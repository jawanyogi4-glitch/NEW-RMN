import { carterColors, TabularAutocomplete, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import Image from 'next/image';
import { Product } from 'types';
import { PackageSearch } from '@/lib/icons';
import {
  getProductsColumnsForAutoFill,
  useProductListForAdItemForm,
} from '@/modules/campaign-forms/ad-item/helper/ad-item-form-auto-targeting.helper';
import NoProductsImage from '@/assets/images/no-products.png';
import { AdItemFormInput } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-types';
import FormHeaderSnippet from '../../../common/form-header-snippet.component';
import AutofillProductList from '../autofill-product-list/autofill-product-list.component';
import styles from './autofill-product-selection.module.scss';

interface IAutoFillProductSelection {
  selected: Array<Product>;
  handleProductSelect: (
    action: { selected: Array<Product>; type: 'add' } | { selected: Product; type: 'remove' },
  ) => void;
}

const AutoFillProductSelection: React.FC<IAutoFillProductSelection> = props => {
  const { selected = [], handleProductSelect } = props;
  const { values } = useFormikContext<AdItemFormInput>();
  const columns = getProductsColumnsForAutoFill();
  const {
    isLoading,
    hasNextPage,
    list: productList,
    handleScroll,
    handleSearch,
  } = useProductListForAdItemForm({
    advertiserIds: values.advertiserId ? [values.advertiserId] : undefined,
    adItemId: values.id,
  });

  return (
    <div className={styles.container}>
      <FormHeaderSnippet
        icon={<PackageSearch />}
        title="Add Products"
        subTitle="Search Products to Add Based on Name and Generate Targeting "
      />
      <div className={styles.body_container}>
        <TabularAutocomplete
          options={productList}
          loading={isLoading}
          enableRowSelection
          showHeader={false}
          columns={columns}
          hideChips
          handleSearch={handleSearch}
          onScroll={handleScroll}
          fallbackContent={
            <div className={styles.no_products_container}>
              <Image src={NoProductsImage} alt="No Products" />
              <Typography variant="body-medium" color={carterColors['text-800']}>
                No Products Found
              </Typography>
              <Typography variant="caption-regular" color={carterColors['text-600']}>
                Looks like we couldn’t find any products.
              </Typography>
            </div>
          }
          hasNextPage={hasNextPage}
          selectedOptions={selected}
          onSelectionChange={newValues => handleProductSelect({ selected: newValues, type: 'add' })}
          inputProps={{
            placeholder: 'Search Products',
          }}
          testId="creative-product-search-input"
        />
        {selected.length > 0 && (
          <AutofillProductList
            tableTitle={`Products Selected: ${selected.length}`}
            products={selected}
            removable
            onProductRemove={item => handleProductSelect({ selected: item, type: 'remove' })}
          />
        )}
      </div>
    </div>
  );
};

export default AutoFillProductSelection;
