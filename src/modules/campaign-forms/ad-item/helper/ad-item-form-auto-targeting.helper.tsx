import { unionBy } from 'lodash';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { FindAutoFillTargetedProductsQueryVariables, Product, ProductFilters, ProductsQueryVariables } from 'types';
import { ColumnDef, createColumnHelper } from 'shyftlabs-dsl';
import ProductService from '@/services/products/product.service';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import ProductCard from '@/components/product-card/product-card.component';

export const useProductListForAdItemForm = (options: ProductFilters = {}) => {
  const productService = useMemo(() => new ProductService(), []);
  const [productFilters, setProductFilters] = useState<ProductsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: options,
  });

  const [productList, setProductList] = useState<Array<Product>>([]);
  const [isFetching, setIsFetching] = useState<boolean>(false);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'product-list-for-autofill', filters: productFilters, setProductList },
    payload =>
      Number(payload.filters.filters.advertiserIds?.length) > 0
        ? productService.getProducts(payload.filters)
        : undefined,
    {
      onSuccess: response => {
        const list = (response?.data?.products.content as Product[]) ?? [];
        setIsFetching(false);
        setProductList(prev => unionBy(prev, list, 'id'));
      },
    },
  );

  const handleSearch = (search?: string) => {
    setProductList([]);
    setIsFetching(true);
    setProductFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleScroll = () => {
    if (!isLoading && !isValidating) {
      const hasMoreData = Number(data?.data?.products.totalCount) > productList.length;
      if (hasMoreData && !isFetching) {
        setIsFetching(true);
        setProductFilters(prev => ({
          ...prev,
          page: Number(prev.page) + 1,
        }));
      }
    }
  };

  return {
    isLoading: isLoading || isValidating,
    pagination: {
      page: productFilters.page,
      pageSize: productFilters.pageSize,
      totalCount: data?.data?.products?.totalCount,
    },
    hasNextPage: Number(data?.data?.products.totalCount) > productList.length,
    list: productList,
    handleSearch,
    handleScroll,
  };
};

export const getProductsColumnsForAutoFill = () => {
  const columnHelper = createColumnHelper<Product>();
  const columns: ColumnDef<Product, any>[] = [
    columnHelper.display({
      id: 'product-card',
      enableSorting: false,
      cell: ({ row }) => <ProductCard product={row.original} />,
    }),
    columnHelper.accessor('maxPrice', {
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
  ];
  return columns;
};

export const usePreSelectedProductListForAdItem = (options: ProductFilters = {}) => {
  const productService = useMemo(() => new ProductService(), []);

  const [productFilters, setProductFilters] = useState<FindAutoFillTargetedProductsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: options,
  });

  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [productList, setProductList] = useState<Array<Product>>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'product-list-pre-selected', variables: productFilters },
    payload => productService.getAdItemAutoFillProducts(payload.variables, { silent: true }),
    {
      onSuccess: response => {
        const list = (response?.findAutoFillTargetedProducts.content as Product[]) ?? [];
        setIsFetching(false);
        setProductList(prev => unionBy(prev, list, 'id'));
      },
    },
  );

  const handleSearch = (search?: string) => {
    setProductList([]);
    setIsFetching(true);
    setProductFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleScroll = () => {
    if (!isLoading && !isValidating) {
      const hasMoreData = Number(data?.findAutoFillTargetedProducts.totalCount) > productList.length;
      if (hasMoreData && !isFetching) {
        setIsFetching(true);
        setProductFilters(prev => ({
          ...prev,
          page: Number(prev.page) + 1,
        }));
      }
    }
  };

  return {
    isLoading: isLoading,
    pagination: {
      page: productFilters.page,
      pageSize: productFilters.pageSize,
      totalCount: data?.findAutoFillTargetedProducts?.totalCount,
    },
    list: productList,
    handleSearch,
    handleScroll,
  };
};
