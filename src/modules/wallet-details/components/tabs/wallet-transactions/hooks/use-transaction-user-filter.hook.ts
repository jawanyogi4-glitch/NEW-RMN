import unionBy from 'lodash/unionBy';
import { useCallback, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import type { TableFilterItem } from 'carter-dsl';
import { SectionType, UsersNameListQueryVariables } from 'types';
import UsersService from '@/services/users/users.service';
import { USER_FILTER_ID } from '../helpers/wallet-transactions.helper';

type UserOption = {
  label: string;
  value: string;
};

const useTransactionUserFilter = () => {
  const usersService = useMemo(() => new UsersService(), []);
  const [usersList, setUsersList] = useState<UserOption[]>([]);
  const [isUserFilterOpen, setIsUserFilterOpen] = useState(false);

  const [usersQuery, setUsersQuery] = useState<UsersNameListQueryVariables>({
    page: 1,
    pageSize: 10,
    sort: '+name',
    filters: {
      active: true,
      section: SectionType.Wallet,
    },
  });
  const usersQueryRef = useRef(usersQuery);
  usersQueryRef.current = usersQuery;

  const {
    data: usersData,
    isLoading: isUsersLoading,
    isValidating: isUsersValidating,
  } = useSWR(
    isUserFilterOpen ? { key: 'wallet-transaction-users-list', vars: usersQuery } : null,
    async payload => {
      const response = await usersService.getUsersNameList(payload.vars, { silent: true });
      return { vars: payload.vars, response };
    },
    {
      onSuccess: result => {
        if (!result?.response?.usersAdvanced) return;
        if (JSON.stringify(result.vars) !== JSON.stringify(usersQueryRef.current)) return;

        const page = Number(result.vars.page) || 1;
        const formatted =
          result.response.usersAdvanced?.content?.map(item => ({
            label: String(item?.name),
            value: String(item?.id),
          })) ?? [];
        setUsersList(prev => (page === 1 ? formatted : unionBy(prev, formatted, 'value')));
      },
    },
  );

  const handleUserSearch = useCallback((search: string) => {
    setUsersList([]);
    setUsersQuery(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search: search || undefined,
      },
    }));
  }, []);

  const handleUserLoadMore = useCallback(() => {
    const totalCount = Number(usersData?.response?.usersAdvanced?.totalCount);
    if (totalCount > usersList.length) {
      setUsersQuery(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  }, [usersData?.response?.usersAdvanced?.totalCount, usersList.length]);

  const userFilterItem = useMemo<TableFilterItem>(
    () => ({
      id: USER_FILTER_ID,
      label: 'Users',
      selectionMode: 'single',
      list: {
        options: usersList,
        totalCount: usersData?.response?.usersAdvanced?.totalCount ?? undefined,
        loading: isUsersLoading || isUsersValidating,
        search: {
          enabled: true,
          placeholder: 'Search users',
          onSearch: handleUserSearch,
        },
        onOpen: () => setIsUserFilterOpen(true),
        onLoadMore: handleUserLoadMore,
      },
    }),
    [
      usersList,
      usersData?.response?.usersAdvanced?.totalCount,
      isUsersLoading,
      isUsersValidating,
      handleUserSearch,
      handleUserLoadMore,
    ],
  );

  return { userFilterItem, usersList };
};

export default useTransactionUserFilter;
