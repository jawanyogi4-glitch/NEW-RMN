import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { unionBy } from 'lodash';
import { ParentCompaniesQueryVariables } from 'types';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import { ParentCompanyDropdownItem } from '@/types/parent-company';

export const useParentCompanyForDropdown = (options?: ParentCompaniesQueryVariables & { blockAPI?: boolean }) => {
  const [activePage, setActivePage] = useState<number>(1);
  const [searchText, setSearchText] = useState<string>();
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const [parentCoList, setParentCoList] = useState<ParentCompanyDropdownItem[]>([]);

  const { data, isLoading, isValidating, mutate } = useSWR(
    {
      key: 'parentCompanyList',
      page: activePage,
      name: searchText,
      setParentCoList,
      filters: options?.filters,
      sort: options?.sort,
      blockAPI: options?.blockAPI,
    },
    payload =>
      !payload.blockAPI
        ? parentCompanyService.getParentCompanies(
            {
              page: payload.page,
              pageSize: 20,
              filters: {
                name: payload.name,
                ...payload.filters,
              },
              sort: payload.sort || '+name',
            },
            { silent: true },
          )
        : undefined,
    {
      onSuccess: res => {
        const content = res?.data?.parentCompanies?.content;
        if (content?.length) {
          const parentList = content.map(parent => ({
            label: parent?.name,
            value: parent?.id as string,
            id: parent?.id as string,
          }));
          setParentCoList(prev => (activePage === 1 ? parentList : unionBy(prev, parentList, 'value')));
        }
      },
    },
  );

  const handleSearch = (text?: string) => {
    if (searchText !== text) {
      setParentCoList([]);
      setActivePage(1);
      setSearchText(text);
    }
  };

  const handleScroll = () => {
    const totalRecords = Number(data?.data?.parentCompanies?.totalCount);
    const currentRecords = parentCoList?.length;
    if (currentRecords < totalRecords) {
      setActivePage(prev => prev + 1);
    }
  };

  return {
    parentCoList,
    isLoading: isLoading || isValidating,
    totalCount: Number(data?.data?.parentCompanies.totalCount),
    refetchParentCompanyList: mutate,
    handleSearch,
    handleScroll,
  };
};
