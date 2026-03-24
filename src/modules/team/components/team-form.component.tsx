import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import { SectionType, UserAdvanced, UserGroupInput, UsersAdvancedQueryVariables, UserType } from 'types';
import { Typography, carterColors, Button as CarterButton, TabularAutocomplete, CarterInput } from 'shyftlabs-dsl';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { Grid } from '@/lib/material-ui';
import UsersService from '@/services/users/users.service';
import { addTeamSchema } from '@/common/schemas.yup';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useUser from '@/contexts/user-data/user-data.hook';
import ROUTES from '@/common/routes';
import PageHeader from '@/components/page-header/page-header.component';
import { NextPageWithLayout } from '@/types/common';
import styles from '../styles/form.module.scss';
import { getTeamFormColumn } from '../helper/team-column.helper';

type TFormInput = Omit<UserGroupInput, 'userIdList'> & {
  userIdList: UserAdvanced[];
  ownerName?: string;
  ownerId?: string;
};

const TeamForm: NextPageWithLayout = () => {
  const router = useRouter();
  const id = router.query.id as string;
  const { user, isAdvertiser } = useUser();
  const userService = new UsersService();
  const { showAlert } = useAlert();
  const isEditForm = !!router.query.id;
  const breadcrumbLabel = isEditForm ? 'Edit Team' : 'Create New Team';
  const breadcrumbs = [{ url: `${ROUTES.WALLET.BASE}?tab=teams`, label: 'Wallet' }, { label: breadcrumbLabel }];

  const [userFilters, setUserFilters] = useState<UsersAdvancedQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
    sort: '+name',
  });
  const [dataOptions, setDataOptions] = useState<UserAdvanced[]>([]);

  const [initialValues, setInitialValues] = useState<TFormInput>({
    name: '',
    userIdList: [],
    ownerName: user?.name ?? '',
    ownerId: user?.id ?? '',
  });

  useSWR(
    {
      key: 'userGroupByIdUpdate',
      id,
    },
    payload => (payload.id ? userService.getUserGroupById({ id: payload.id }) : undefined),
    {
      onSuccess: response => {
        const userGroupById = response?.userGroupById;
        const item: any = {
          name: userGroupById?.name ?? '',
          ownerName: userGroupById?.ownerName ?? '',
          ownerId: userGroupById?.ownerId ?? '',
          userIdList:
            userGroupById?.usersMapping?.map((userItem: any) => ({
              id: userItem.id,
              name: userItem.name,
              email: userItem.email,
              userType: userItem.userType,
              roleType: userItem.role,
              advertisersMapping: userItem.advertisersMapping,
            })) ?? [],
        };
        setInitialValues(prev => ({ ...prev, ...item }));
      },
    },
  );

  const {
    data: usersList,
    isLoading,
    isValidating,
  } = useSWR(
    {
      key: 'getAllUsers',
      ...userFilters,
      isAdvertiser,
    },
    payload =>
      userService.getAllUsers(
        {
          page: payload.page,
          pageSize: payload.pageSize,
          filters: {
            search: payload.filters.search,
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
        setDataOptions(prev => (userFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const onSubmit = async (values: TFormInput) => {
    const { ownerId: _ownerId, ownerName: _ownerName, ...rest } = values;
    const payload: UserGroupInput = {
      ...rest,
      userIdList: values?.userIdList?.map(item => item.id),
    };
    if (isEditForm) {
      const response = await userService.updateTeam({
        id,
        userInput: payload,
      });
      if (response?.updateUserGroup?.id) {
        showAlert('Team Updated Successfully!', AlertVariant.SUCCESS);
        router.push({
          pathname: ROUTES.WALLET.BASE,
          query: {
            tab: 'teams',
          },
        });
      }
    } else {
      const response = await userService.createTeam({ input: payload });
      if (response?.createUserGroup?.id) {
        showAlert('Team Created Successfully!', AlertVariant.SUCCESS);
        router.push({
          pathname: ROUTES.WALLET.BASE,
          query: {
            tab: 'teams',
          },
        });
      }
    }
  };

  const { handleChange, handleSubmit, touched, setFieldValue, errors, values, isValid, dirty } = useFormik<TFormInput>({
    initialValues,
    enableReinitialize: true,
    validationSchema: addTeamSchema,
    onSubmit,
  });

  useEffect(() => {
    if (!values.ownerId && user) {
      setInitialValues(prev => ({
        ...prev,
        accountId: user.accountId,
        ownerId: user.id,
        ownerName: user.name as string,
      }));
    }
  }, [user, values.ownerId]);

  const columns = getTeamFormColumn();

  return (
    <form onSubmit={handleSubmit}>
      <PageHeader
        title={isEditForm ? 'Edit Team' : 'Create New Team'}
        breadcrumbs={breadcrumbs}
        ActionComponent={() => (
          <div className={styles.headActionForm}>
            <CarterButton
              label="Back"
              variant="text-only"
              type="button"
              size="small"
              onClick={() => {
                router.push(ROUTES.WALLET.TEAM);
              }}
            />
            <CarterButton
              data-testid="submit-button"
              type="submit"
              size="small"
              label={isEditForm ? 'Save Changes' : 'Create Team'}
              disabled={!isValid || !dirty}
              variant="primary"
            />
          </div>
        )}
      />
      <div className={styles.container}>
        <section className={styles.first_section}>
          <Typography variant="h3-semibold" color={carterColors['text-900']}>
            Team Details
          </Typography>
          <Grid container spacing={2}>
            <Grid item md={6} sm={12} xs={12}>
              <CarterInput
                type="text"
                name="name"
                id="name"
                value={values.name}
                onChange={handleChange}
                width="100%"
                labelProps={{
                  label: 'Team Name',
                  required: true,
                }}
                errorMessage={touched.name && errors.name ? errors.name : ''}
              />
            </Grid>

            <Grid item md={6} sm={12} xs={12}>
              <CarterInput
                type="text"
                name="createdBy"
                id="createdBy"
                disabled
                value={`${values.ownerName || ''} ${values.ownerId === user?.id ? ' (You)' : ''}`}
                width="100%"
                labelProps={{
                  label: 'Created by',
                }}
              />
            </Grid>
          </Grid>
        </section>

        <section className={styles.second_section}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Add Team Members&nbsp;&#x2a;
          </Typography>
          <TabularAutocomplete
            inputProps={{
              placeholder: 'Search Individual Users',
            }}
            handleSearch={search => {
              setDataOptions([]);
              setUserFilters(prev => ({
                ...prev,
                page: 1,
                filters: {
                  ...prev.filters,
                  search,
                },
              }));
            }}
            onScroll={() => {
              setUserFilters(prev => ({
                ...prev,
                page: prev.page + 1,
              }));
            }}
            selectedOptions={values.userIdList}
            enableRowSelection
            loading={isLoading || isValidating}
            onSelectionChange={val => {
              setFieldValue('userIdList', val);
            }}
            hasNextPage={Number(usersList?.data.usersAdvanced.totalCount) > dataOptions.length}
            options={dataOptions}
            columns={columns}
          />
          {isEditForm && (
            <Typography color={carterColors['text-600']}>
              {`Note: Adding or removing users access won't affect current running ad items, and will only impact new ad
            items`}
            </Typography>
          )}
        </section>
      </div>
    </form>
  );
};

TeamForm.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default TeamForm;
