import { useEffect, useMemo, useState } from 'react';
import unionBy from 'lodash/unionBy';
import useSWR from 'swr';
import { UserAdvancedFilters, UsersAdvancedQueryVariables } from 'types';
import { UserDropDownItem } from '@/types/users';
import UsersService from '@/services/users/users.service';

export const useUserListForDropdown = () => {
  const userService = useMemo(() => new UsersService(), []);
  const [userList, setUserList] = useState([]);
  const [userFilters, setUserFilters] = useState<UsersAdvancedQueryVariables>({
    page: 1,
    pageSize: 20,
    filters: {
      active: true,
    },
    sort: '+name',
  });

  const { data, isLoading, isValidating } = useSWR(
    {
      key: 'getAllUsers',
      filters: userFilters,
    },
    payload =>
      userService.getAllUsers(
        {
          ...payload.filters,
        },
        { silent: true },
      ),
  );

  const handleSearch = (search?: string) => {
    setUserList([]);
    setUserFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleScroll = () => {
    const totalRecords = Number(data?.data?.usersAdvanced?.totalCount);
    const currentRecords = userList?.length;
    if (currentRecords < totalRecords) {
      setUserFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  const handleFilterChange = (filters: UserAdvancedFilters) => {
    setUserList([]);
    setUserFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        ...filters,
      },
    }));
  };

  useEffect(() => {
    if (data?.data?.usersAdvanced?.content?.length) {
      const responseList = data?.data?.usersAdvanced?.content ?? [];
      const dataList: UserDropDownItem[] = responseList?.map(item => ({
        label: item?.name as string,
        value: item?.id,
        id: item?.id as string,
      }));
      setUserList(prev => (userFilters.page === 1 ? dataList : (unionBy(prev, dataList, 'value') as any)));
    }
  }, [data]);

  return {
    userList,
    isLoading: isLoading || isValidating,
    totalCount: Number(data?.data?.usersAdvanced?.totalCount),
    handleSearch,
    handleScroll,
    handleFilterChange,
  };
};
