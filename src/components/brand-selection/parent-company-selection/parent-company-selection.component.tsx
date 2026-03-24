import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import { ParentCompaniesQueryVariables, ParentCompany } from 'types';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import SelectionTable from '../../selection-field/selection-table/selection-table.component';
import { BrandSelectionOption, BrandSelectionType } from '../brand-selection.types';
import { getParentCompanyColumns } from '../brand-selection.helpers';

interface IParentCompanySelection {
  selectedItems: Array<BrandSelectionOption>;
  handleAddClick: (item: BrandSelectionOption) => void;
}

const ParentCompanySelection: React.FC<IParentCompanySelection> = props => {
  const { selectedItems, handleAddClick } = props;
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);

  const [filters, setFilters] = useState<ParentCompaniesQueryVariables>({
    page: 1,
    pageSize: 5,
    filters: {},
    sort: '+name',
  });

  const { data, isLoading, isValidating } = useSWR({ key: 'parent-companies', filters }, payload =>
    parentCompanyService.getParentCompanies(payload.filters, { silent: true }),
  );

  const handleAddButtonClick = (item: ParentCompany) => {
    handleAddClick({
      id: item.id || '',
      type: BrandSelectionType.ParentCompany,
      item: {
        name: item.name || '',
        advertiserMappings: item.advertiserMappings || [],
      },
    });
  };

  const isAlreadyAdded = (item: ParentCompany) =>
    selectedItems.some(selected => Number(selected.id) === Number(item.id));

  const columns = getParentCompanyColumns({
    handleAddClick: handleAddButtonClick,
    isAlreadyAdded,
  });

  const handleSearch = (name: string) => {
    setFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        name,
      },
    }));
  };

  const handlePaginationChange = (page: number, pageSize: number) => {
    setFilters(prev => ({
      ...prev,
      page,
      pageSize,
    }));
  };

  return (
    <SelectionTable
      data={data?.data?.parentCompanies?.content?.filter((item): item is ParentCompany => item !== null) ?? []}
      columns={columns}
      loading={isLoading || isValidating}
      config={{
        searchPlaceholder: 'Search Parent Company',
        pageSize: filters.pageSize || undefined,
        pageSizeOptions: [5],
        testId: 'parent-company-selection',
      }}
      pagination={{
        pageNo: filters.page || 1,
        pageSize: filters.pageSize || 5,
        totalCount: Number(data?.data?.parentCompanies?.totalCount || 0),
      }}
      onSearch={handleSearch}
      onPaginationChange={handlePaginationChange}
    />
  );
};

export default ParentCompanySelection;
