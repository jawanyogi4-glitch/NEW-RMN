import unionBy from 'lodash/unionBy';
import { useMemo, useState, useEffect } from 'react';
import useSWR from 'swr';
import { ParentCompaniesQueryVariables, ParentCompany } from 'types';
import { PriorityFilters, PriorityFiltersProps } from 'shyftlabs-dsl';
import { SelectList } from '@/types/common';
import ParentCompanyService from '@/services/parent-company/parent-company.service';

type IParentCompanyDropdown<Type> = Omit<
  PriorityFiltersProps<Type, 'single'>,
  'placeholder' | 'options' | 'loading' | 'onSearch' | 'onFocus' | 'onBlur' | 'onScroll' | 'onChange'
> & {
  onChange?: (selectedParent: SelectList | null, advertiserMappings: SelectList[]) => void;
};

const ParentCompanyDropdown = <Type,>(props: IParentCompanyDropdown<Type>) => {
  const { onChange, ...restProps } = props;
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);

  const [parentList, setParentList] = useState<Array<SelectList>>([]);
  const [parentCompanyData, setParentCompanyData] = useState<Record<string, ParentCompany>>({});

  const [parentFilters, setParentFilters] = useState<ParentCompaniesQueryVariables>({
    page: 1,
  });

  const { data, isLoading, isValidating } = useSWR(
    { key: 'parentList', filters: parentFilters },
    payload =>
      parentCompanyService.getParentCompanies(
        {
          ...payload.filters,
          pageSize: 10,
          sort: '+name',
        },
        {
          silent: false,
        },
      ),
    {
      onSuccess: response => {
        if (!response?.data?.parentCompanies?.content) {
          return;
        }
        const formattedList = response.data.parentCompanies.content
          .filter(item => item != null)
          .map(item => ({
            label: item?.name,
            value: item?.id,
          }));
        const newParentData: Record<string, ParentCompany> = {};
        response.data.parentCompanies.content.forEach(item => {
          if (item?.id) {
            newParentData[item.id] = item;
          }
        });
        
        setParentList(prev => {
          const newParentList = parentFilters.page === 1 ? formattedList : unionBy(prev, formattedList, 'value');
          return newParentList;
        });
        setParentCompanyData(prev => ({ ...prev, ...newParentData }));
      },
    },
  );

  const handleSearch = (name?: string) => {
    setParentFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        name,
      },
    }));
  };

  const handleScroll = () => {
    if (Number(data?.data?.parentCompanies?.totalCount) > parentList.length) {
      setParentFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  useEffect(() => {
    if (data?.data?.parentCompanies?.content && parentList.length === 0 && !isLoading && !isValidating) {
      
      const formattedList = data.data.parentCompanies.content
        .filter(item => item != null)
        .map(item => ({
          label: item?.name,
          value: item?.id,
        }));

      setParentList(formattedList);
    }
  }, [data, parentList.length, isLoading, isValidating]);

  const handleParentChange = (selectedParent: SelectList | null) => {
    
    const advertiserMappings: SelectList[] = [];
    
    if (selectedParent?.value && typeof selectedParent.value === 'string') {
      const parentData = parentCompanyData[selectedParent.value];
      
      if (parentData && parentData.advertiserMappings) {
        let mappingsArray = parentData.advertiserMappings;

        if (typeof parentData.advertiserMappings === 'string') {
          try {
            mappingsArray = JSON.parse(parentData.advertiserMappings);
          } catch {
            mappingsArray = [];
          }
        }

        if (Array.isArray(mappingsArray)) {
          const validMappings = mappingsArray.filter(mapping => mapping && mapping.name && mapping.id);

          const transformedAdvertisers = validMappings.map((mapping: any) => ({
            label: mapping.name,
            value: mapping.id.toString(),
          }));
          advertiserMappings.push(...transformedAdvertisers);
        }
      }
    }
    
    if (onChange) {
      onChange(selectedParent, advertiserMappings);
    }
  };

  return (
    <PriorityFilters
      loading={isLoading || isValidating}
      placeholder="Parent Advertiser"
      options={parentList}
      onSearch={handleSearch}
      onScroll={handleScroll}
      onChange={handleParentChange}
      testId={props.testId}
      searchInputProps={{
        'data-testid': 'campaign-parent-filter-first',
      }}
      clearButtonProps={{
        'data-testid': 'campaign-parent-filter-last',
      }}
      {...restProps}
    />
  );
};

export default ParentCompanyDropdown;
