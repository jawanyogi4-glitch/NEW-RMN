import {
  carterColors,
  CarterSwitch,
  ColumnDef,
  createColumnHelper,
  TabularAutocomplete,
  Typography,
} from 'shyftlabs-dsl';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { ProductsQueryVariables, Product, CreativeSizeType, AdItemType } from 'types';
import unionBy from 'lodash/unionBy';
import { useFormikContext } from 'formik';
import Image from 'next/image';
import ProductService from '@/services/products/product.service';
import Field from '@/components/field/field.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { useAdItemDetails } from '@/modules/campaign-forms/contexts/ad-item-details.provider';
import ProductCard from '@/components/product-card/product-card.component';
import NoProductsImage from '@/assets/images/no-products.png';
import styles from '../../styles/common/linked-product.module.scss';
import { CreativeFormInput, useCreativeFormContext } from '../../context/creative-form.provider';

const getProductsColumns = () => {
  const columnHelper = createColumnHelper<Product>();
  const columns: ColumnDef<Product, any>[] = [
    columnHelper.display({
      id: 'product-card',
      enableSorting: false,
      cell: ({ row }) => <ProductCard product={row.original} />,
    }),
    columnHelper.accessor('maxPrice', {
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip className={styles.price_text} />,
    }),
  ];
  return columns;
};

interface ILinkedProducts {
  isCompanionAd?: boolean;
}

const LinkedProducts: React.FC<ILinkedProducts> = props => {
  const { isCompanionAd = false } = props;
  const { values, errors, setFieldValue, setValues, touched, submitCount } = useFormikContext<CreativeFormInput>();
  const { isViewMode } = useCreativeFormContext();
  const productService = useMemo(() => new ProductService(), []);
  const { adItem } = useAdItemDetails();
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const isProductAd = isCompanionAd
    ? values.companionAdType === AdItemType.Product
    : values.sizeType === CreativeSizeType.Product;

  const isNativeFixed = isCompanionAd
    ? values.companionAdType === AdItemType.NativeFixed
    : values.sizeType === CreativeSizeType.NativeFixed;

  const [productFilters, setProductFilters] = useState<ProductsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [productList, setProductList] = useState<Array<Product>>([]);
  const [nonAvailableProducts, setNonAvailableProducts] = useState<string>('');

  const { data, isLoading, isValidating } = useSWR(
    { key: 'product-list', setProductList, filters: productFilters, advertiserId: adItem?.advertiserId },
    payload =>
      productService.getProducts(
        {
          ...payload.filters,
          filters: {
            ...payload.filters.filters,
            ...(payload.advertiserId && { advertiserIds: [payload.advertiserId] }),
          },
        },
        { silent: false },
      ),
    {
      onSuccess: response => {
        const list = (response.data?.products.content as Product[]) ?? [];
        setProductList(prev => (productFilters.page === 1 ? list : unionBy(prev, list, 'id')));
      },
    },
  );

  const handleSearch = (search: string) => {
    setIsPopupOpen(true);
    setProductFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const onProductEnter = async (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (['Enter', 'NumpadEnter'].includes(event.key) && !isProductAd) {
      const partNumbersSkuIds = event.currentTarget.value
        .split(',')
        .map((word: string) => word.trim())
        .filter(Boolean);
      if (partNumbersSkuIds.length > 0) {
        const response = await productService.getProducts({
          page: 1,
          pageSize: partNumbersSkuIds.length,
          filters: {
            partNumbersSkuIds,
            ...(adItem?.advertiserId && { advertiserIds: [adItem?.advertiserId] }),
          },
        });
        const productList = (response.data?.products?.content as Array<Product>) ?? [];
        handleProductSelect(productList);
        setIsPopupOpen(false);
        const notFoundParts = partNumbersSkuIds
          .filter(p => !productList.some(item => item?.partNumber === p || item?.primarySkuId === p))
          .join(', ');
        setNonAvailableProducts(notFoundParts);
      }
    }
  };

  const handleScroll = () => {
    if (!isLoading && !isValidating) {
      if (Number(data?.data?.products.totalCount) > productList.length) {
        setProductFilters(prev => ({
          ...prev,
          page: Number(prev.page) + 1,
        }));
      }
    }
  };

  const handleProductSelect = (selected: Array<Product>) => {
    setIsPopupOpen(false);
    if (selected?.[0]?.thumbnail && isProductAd) {
      const thumbnailUrl = selected?.[0]?.thumbnail;
      setFieldValue(isCompanionAd ? 'companionMetadata.contentUrl' : 'contentUrl', thumbnailUrl);
    }
    setFieldValue('productIdList', selected);
  };

  const handleProductRemove = (product: Product) => {
    const contentUpdate = isCompanionAd ? { companionMetadata: { contentUrl: '' } } : { contentUrl: '' };
    setValues(prev => ({
      ...prev,
      productIdList: prev.productIdList?.filter(productItem => productItem.id !== product.id),
      ...(isProductAd && contentUpdate),
    }));
  };

  const columns = getProductsColumns();

  return (
    <div className={styles.container}>
      <Field
        label="Link up Products"
        required={isProductAd}
        errorMessage={(touched.productIdList || submitCount > 0) && errors.productIdList}
        RightComponent={() =>
          !isProductAd ? (
            <div className={styles.switch_container}>
              <Typography fontWeight="Medium" color={carterColors['text-900']}>
                Native + Product
              </Typography>
              <CarterSwitch
                id="native + product"
                checked={Boolean(values.showProducts)}
                disabled={isViewMode || isNativeFixed}
                onChange={({ target }) => setFieldValue('showProducts', target.checked)}
              />
            </div>
          ) : null
        }
      >
        {!isViewMode && (
          <TabularAutocomplete
            options={productList ?? []}
            selectedOptions={values.productIdList ?? []}
            loading={isLoading || isValidating}
            columns={columns}
            showHeader={false}
            hideChips
            handleSearch={handleSearch}
            isModalOpen={isPopupOpen}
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
            onScroll={handleScroll}
            mode={isProductAd ? 'single' : 'multiple'}
            onSelectionChange={handleProductSelect}
            hasNextPage={Number(data?.data?.products.totalCount) > productList.length}
            enableRowSelection
            testId="creative-product-search-input"
            handleModalClose={() => setIsPopupOpen(false)}
            inputProps={{
              placeholder: 'Search Products',
              disabled: isNativeFixed && !values.showProducts,
              onFocus: () => setIsPopupOpen(true),
              onKeyDown: onProductEnter,
            }}
          />
        )}
        {Number(values.productIdList?.length) > 0 && (
          <div className={styles.selected_container}>
            {values.productIdList?.map(item => (
              <ProductCard key={item.id} product={item} onRemove={!isViewMode ? handleProductRemove : undefined} />
            ))}
            {!!nonAvailableProducts && (
              <Typography variant="caption-regular" color={carterColors['red-500']}>
                No products found for the given IDs : {nonAvailableProducts}
              </Typography>
            )}
          </div>
        )}
      </Field>
    </div>
  );
};

export default LinkedProducts;
