import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import { ColumnDef, createColumnHelper, OverflowList, Typography } from 'carter-dsl';
import {
  RoleType,
  SectionType,
  User,
  UserAdvanced,
  UserGroup,
  UserGroupInput,
  UsersAdvancedQueryVariables,
  UserType,
} from 'types';
import { addTeamSchema } from '@/common/schemas.yup';
import { toTitleCase } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useUser from '@/contexts/user-data/user-data.hook';
import UsersService from '@/services/users/users.service';
import { showAlert } from '@/redux/actions';

type TeamFormInput = Omit<UserGroupInput, 'userIdList'> & {
  userIdList: UserAdvanced[];
  ownerName: string;
  ownerId: string;
};

const getEmptyTeamFormValues = (user?: Pick<User, 'id' | 'name'> | null): TeamFormInput => ({
  name: '',
  userIdList: [],
  ownerName: user?.name ?? '',
  ownerId: user?.id ?? '',
});

const toUserGroupInput = (values: TeamFormInput): UserGroupInput => ({
  name: values.name,
  userIdList: values.userIdList.map(item => item.id),
});

const mapUserGroupToFormValues = (userGroup: UserGroup): TeamFormInput => {
  const mappedUsers =
    userGroup.usersMapping?.map(
      userItem =>
        ({
          id: String(userItem.id),
          name: userItem.name,
          email: userItem.email,
          userType: userItem.userType,
          roleType: userItem.role as RoleType,
          accountId: '',
          preferredAccountId: '',
          advertiserAccess: {
            advertisersMapping: userItem.advertisersMapping,
          },
        } as UserAdvanced),
    ) ?? [];

  return {
    name: userGroup.name ?? '',
    userIdList: mappedUsers,
    ownerName: userGroup.ownerName ?? '',
    ownerId: userGroup.ownerId ?? '',
  };
};

export const getTeamFormSelectColumns = () => {
  const columnHelper = createColumnHelper<UserAdvanced>();
  const columns: ColumnDef<UserAdvanced, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: info => (
        <Typography length={30} variant="body-medium">
          {info.getValue()}
        </Typography>
      ),
      enableSorting: false,
    }),
    columnHelper.accessor('email', {
      header: 'Email',
      cell: info => <Typography variant="body-medium">{info.getValue()}</Typography>,
      enableSorting: false,
    }),
    columnHelper.accessor('userType', {
      header: 'User Type',
      cell: info => <Typography variant="body-medium">{toTitleCase(info.getValue() ?? '')}</Typography>,
      enableSorting: false,
    }),
    columnHelper.accessor('advertiserAccess.advertisersMapping', {
      header: 'Brands',
      cell: info => {
        const mapping = info.getValue() ?? [{ advertiserName: '--' }];
        return (
          <OverflowList
            items={Array.isArray(mapping) ? mapping : [mapping]}
            getLabel={item => item?.advertiserName ?? ''}
            variant="body-medium"
            noWrap
          />
        );
      },
      enableSorting: false,
    }),
    columnHelper.accessor('roleType', {
      header: 'Role',
      cell: info => <Typography variant="body-medium">{toTitleCase(String(info.getValue() ?? ''))}</Typography>,
      enableSorting: false,
    }),
  );
  return columns;
};

const useTeamFormUsers = () => {
  const { isAdvertiser } = useUser();
  const userService = useMemo(() => new UsersService(), []);
  const [userOptions, setUserOptions] = useState<UserAdvanced[]>([]);
  const [userFilters, setUserFilters] = useState<UsersAdvancedQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
    sort: '+name',
  });

  const { data, isLoading, isValidating } = useSWR(
    { key: 'getAllUsers', ...userFilters, isAdvertiser },
    payload =>
      userService.getAllUsers(
        {
          page: payload.page,
          pageSize: payload.pageSize,
          filters: {
            search: payload.filters?.search,
            userType: payload.isAdvertiser ? UserType.Advertiser : null,
            section: SectionType.Wallet,
          },
          sort: payload.sort,
        },
        { silent: true },
      ),
    {
      onSuccess: response => {
        const modifiedData = (response.data.usersAdvanced.content as UserAdvanced[]) ?? [];
        setUserOptions(prev => (userFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const handleSearch = (search: string) => {
    setUserOptions([]);
    setUserFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleLoadMore = () => {
    setUserFilters(prev => ({
      ...prev,
      page: (prev.page ?? 1) + 1,
    }));
  };

  return {
    userOptions,
    totalCount: data?.data.usersAdvanced.totalCount ?? 0,
    isLoading: isLoading || isValidating,
    handleSearch,
    handleLoadMore,
  };
};

export const useTeamForm = () => {
  const router = useRouter();
  const id = router.query.id as string;
  const isEditForm = !!id;
  const pageTitle = isEditForm ? 'Edit Team' : 'Create New Team';

  const { user } = useUser();
  const userService = useMemo(() => new UsersService(), []);
  const columns = useMemo(() => getTeamFormSelectColumns(), []);
  const { userOptions, totalCount, isLoading, handleSearch, handleLoadMore } = useTeamFormUsers();

  const { data: userGroupResponse } = useSWR({ key: 'userGroupByIdUpdate', id }, payload =>
    payload.id ? userService.getUserGroupById({ id: payload.id }) : undefined,
  );

  const initialValues = useMemo(() => {
    const userGroup = userGroupResponse?.userGroupById;
    if (isEditForm && userGroup) {
      return mapUserGroupToFormValues(userGroup);
    }
    return getEmptyTeamFormValues(user);
  }, [isEditForm, userGroupResponse?.userGroupById, user]);

  const onSubmit = async (formValues: TeamFormInput) => {
    const payload = toUserGroupInput(formValues);

    if (isEditForm) {
      const response = await userService.updateTeam({ id, userInput: payload });
      if (response?.updateUserGroup?.id) {
        showAlert({ title: 'Team Updated Successfully!', variant: AlertVariant.SUCCESS });
        router.push(ROUTES.WALLET.TEAM);
      }
      return;
    }

    const response = await userService.createTeam({ input: payload });
    if (response?.createUserGroup?.id) {
      showAlert({ title: 'Team Created Successfully!', variant: AlertVariant.SUCCESS });
      router.push(ROUTES.WALLET.TEAM);
    }
  };

  const formik = useFormik<TeamFormInput>({
    initialValues,
    enableReinitialize: true,
    validationSchema: addTeamSchema,
    onSubmit,
  });

  const handleMembersChange = (ids: string[]) => {
    const knownUsers = unionBy(formik.values.userIdList, userOptions, 'id');
    formik.setFieldValue(
      'userIdList',
      knownUsers.filter(item => ids.includes(String(item.id))),
    );
    formik.setFieldTouched('userIdList', true, false);
  };

  const createdByValue = `${formik.values.ownerName}${formik.values.ownerId === user?.id ? ' (You)' : ''}`;

  return {
    formik,
    isEditForm,
    pageTitle,
    columns,
    tableData: userOptions,
    totalCount,
    isLoading,
    createdByValue,
    handleMembersChange,
    handleSearch,
    handleLoadMore,
  };
};
