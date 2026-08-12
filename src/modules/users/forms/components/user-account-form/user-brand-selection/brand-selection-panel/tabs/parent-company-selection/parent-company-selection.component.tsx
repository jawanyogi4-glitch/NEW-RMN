import React, { ChangeEventHandler, useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import { SearchField, Table, Typography, carterColors, type TablePaginationState } from 'carter-dsl';
import { ParentCompaniesQueryVariables, ParentCompany } from 'types';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import { BrandSelectionOption, BrandSelectionType } from '../../../../../../helper/user-brand-selection.types';
import { getParentCompanyColumns } from '../../../../../../helper/user-brand-selection.helper';
import styles from '../../brand-selection-panel.module.scss';

export interface IParentCompanySelection {
  selectedItems: Array<BrandSelectionOption>;
  handleAddClick: (item: BrandSelectionOption) => void;
  disabled?: boolean;
  testId?: string;
}

const ParentCompanySelection: React.FC<IParentCompanySelection> = props => {
  const { selectedItems, handleAddClick, disabled = false, testId = 'parent-company-selection' } = props;
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);

  const [filters, setFilters] = useState<ParentCompaniesQueryVariables>({
    page: 1,
    pageSize: 5,
    filters: {},
    sort: '+name',
  });

  const { data, isLoading, isValidating } = useSWR({ key: 'user-form-parent-companies', filters }, payload =>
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

  const columns = useMemo(
    () =>
      getParentCompanyColumns({
        handleAddClick: handleAddButtonClick,
        isAlreadyAdded,
        disabled,
        testId,
      }),
    [selectedItems, disabled, testId],
  );

  const handleSearchChange = useCallback<ChangeEventHandler<HTMLInputElement>>(event => {
    const name = event.target.value.trim() || undefined;
    setFilters(prev => {
      if (prev.filters?.name === name) {
        return prev;
      }
      return {
        ...prev,
        page: 1,
        filters: {
          ...prev.filters,
          name,
        },
      };
    });
  }, []);

  const handlePaginationChange = (next: TablePaginationState) => {
    setFilters(prev => ({
      ...prev,
      page: next.pageNo,
      pageSize: next.pageSize,
      sort: next.sort?.[0] ? `${next.sort[0].desc ? '-' : '+'}${next.sort[0].id}` : prev.sort,
    }));
  };

  const totalCount = Number(data?.data?.parentCompanies?.totalCount || 0);

  return (
    <div className={styles.tab_content} data-testid={testId}>
      <div className={styles.search_row}>
        <SearchField
          className={styles.search_input}
          placeholder="Search parent company"
          debounceMs={500}
          onChange={handleSearchChange}
          data-testid="user-search-brands-input"
        />
      </div>
      <Table
        columns={columns}
        data={data?.data?.parentCompanies?.content?.filter((item): item is ParentCompany => item !== null) ?? []}
        loading={isLoading || isValidating}
        embedded
        fixedColumns={{ right: 1 }}
        pageSizeOptions={[5]}
        tableTitle={({ totalCount: count }) => (
          <Typography variant="body-strong" color={carterColors['neutral-500']}>
            Items Found: {count}
          </Typography>
        )}
        pagination={{
          pageNo: filters.page || 1,
          pageSize: filters.pageSize || 5,
          totalCount,
          sort: [{ id: 'name', desc: Boolean(filters.sort?.startsWith('-')) }],
        }}
        onPaginationChange={handlePaginationChange}
        data-testid={`${testId}-table`}
      />
    </div>
  );
};

export default ParentCompanySelection;
