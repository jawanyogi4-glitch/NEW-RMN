import React, { useEffect, useRef, useState } from 'react';
import { FormikProvider, useFormik } from 'formik';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { Button, PageHeader, showSnackbar } from 'carter-dsl';
import { AccessLevel, PermissionManagementInput, PermissionType, UserType } from 'types';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { addNewUserSchema } from '@/common/schemas.yup';
import { FallbackRole, PERMISSION_LEVELS, PERMISSION_SCOPES, USER_ROLE } from '@/common/constants';
import UsersService from '@/services/users/users.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { NextPageWithLayout } from '@/types/common';
import ROUTES from '@/common/routes';
import { handleNavigateBack } from '@/common/routing-helper';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { convertBrandSelectionToBackendFormat } from '../helper/user-brand-selection.helper';
import { BrandSelectionOption, BrandSelectionType } from '../helper/user-brand-selection.types';
import { AdvertiserMappingItem, UserFormInput, UserSubmitInput } from '../helper/user-form.helper';
import {
  advertiser_permissions,
  getRoles,
  PERMISSIONS,
  publisher_permissions,
} from '../helper/user-roles-permissions.helper';
import UserProfileForm from '../components/user-profile-form/user-profile-form.component';
import UserAccountForm from '../components/user-account-form/user-account-form.component';
import UserApiKeyComponent from '../components/user-api-key/user-api-key.component';
import UserRolesPermissions from '../components/user-roles-permissions/user-roles-permissions.component';
import styles from './user-form.module.scss';

const ADVERTISER_CUSTOM_PERMISSION_TYPES = [
  PermissionType.AllAdvertiserCampaigns,
  PermissionType.ReportGeneration,
  PermissionType.UserManagement,
  PermissionType.Wallet,
  PermissionType.InsightDashboard,
  PermissionType.PublicApiAccess,
  PermissionType.OffsiteCampaigns,
  PermissionType.OffsiteFee,
  PermissionType.OffsiteBilling,
] as const;

const INITIAL_USER_FORM_VALUES: UserFormInput = {
  firstName: '',
  lastName: '',
  email: '',
  timeZoneName: '',
  userType: '',
  selectedBrands: [] as BrandSelectionOption[],
  roleType: '',
  permissions: {},
  allowAllAdvertisers: false,
};

const UserForm: NextPageWithLayout = () => {
  const { enableAPIExpose } = useFeatureFlag();
  const [formInitialValues, setFormInitialValues] = useState<UserFormInput>(INITIAL_USER_FORM_VALUES);
  const { user: loggedInUser, permission: currentPermissions, refetchUser } = useUser();
  const router = useRouter();
  const isSameUser = router.query?.id === loggedInUser?.id;
  const isOnboardingPending = useRef<boolean>(false);
  const hasFullAccess = currentPermissions?.USER_MANAGEMENT.fullAccess;
  const isEditForm = !!router.query.id;

  const isPublicAPIFeatureEnabled = enableAPIExpose && currentPermissions?.PUBLIC_API_ACCESS?.fullAccess;

  const onSubmit = (values: UserFormInput) => {
    const accountId = loggedInUser?.accountId ?? '';

    const brandSelectionResult = convertBrandSelectionToBackendFormat(values.selectedBrands || []);
    let advertiserAccess: UserSubmitInput['advertiserAccess'] =
      brandSelectionResult.advertiserAccess.length > 0 ? brandSelectionResult.advertiserAccess : null;

    let permissions: PermissionManagementInput[] | null = Object.keys(values.permissions).map(key => {
      const permission = values.permissions[key as PermissionType] as string;
      return {
        accessLevel: PERMISSION_SCOPES[permission] || FallbackRole[values.roleType],
        permissionType: key,
      };
    });

    if (!permissions?.length) {
      permissions = null;
    }

    let allowAllAdvertisers = values.allowAllAdvertisers;
    if (values.userType === UserType.Advertiser) {
      allowAllAdvertisers = false;
    } else if (values.userType === UserType.Publisher && allowAllAdvertisers) {
      advertiserAccess = null;
    }

    const userId: string = router.query.id as string;

    if (values.roleType !== USER_ROLE.CUSTOM_USER) {
      permissions = getRoles(values);
    }
    if (values.userType === UserType.Advertiser && values.roleType === USER_ROLE.CUSTOM_USER && permissions) {
      permissions = permissions.filter(item =>
        ADVERTISER_CUSTOM_PERMISSION_TYPES.includes(
          item.permissionType as (typeof ADVERTISER_CUSTOM_PERMISSION_TYPES)[number],
        ),
      );

      for (const permissionType of [PermissionType.OffsiteFee, PermissionType.OffsiteBilling]) {
        if (!permissions.some(item => item.permissionType === permissionType)) {
          permissions.push({ accessLevel: AccessLevel.NoAccess, permissionType });
        }
      }
    }

    const userMutationFields = {
      name: `${values.firstName} ${values.lastName}`,
      accountId,
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      userType: values.userType.toUpperCase(),
      phone: '000-000-0000',
      roleType: values.roleType.toUpperCase(),
      timeZoneName: values.timeZoneName,
      active: true,
      enableTwoFactorAuthentication: false,
      isFirstTimeLogin: true,
      useCustomBranding: false,
      permissions: permissions ?? [],
      allowAllAdvertisers: allowAllAdvertisers || false,
    };

    if (userId) {
      if (isSameUser) {
        usersService
          .updateSelfUser({
            id: userId,
            selfUpdateInput: {
              name: `${values.firstName} ${values.lastName}`,
              firstName: values.firstName,
              lastName: values.lastName,
              timeZoneName: values.timeZoneName,
            },
          })
          .then(() => {
            showSnackbar({ message: 'User Updated', type: 'success', testId: 'user-update-success-message' });
            refetchUser();
            handleNavigateBack(router, ROUTES.USERS.BASE);
          })
          .catch(() => {
            showSnackbar({ message: 'User Update Failed', type: 'error' });
          });
      } else {
        usersService
          .updateUser({
            id: userId,
            ...userMutationFields,
            ...(!(allowAllAdvertisers || false) && {
              advertiserAccess,
            }),
          })
          .then(() => {
            showSnackbar({ message: 'User Updated', type: 'success', testId: 'user-update-success-message' });
            handleNavigateBack(router, ROUTES.USERS.BASE);
          })
          .catch(() => {});
      }
    } else {
      usersService
        .createUser({
          ...userMutationFields,
          advertiserAccess: advertiserAccess || null,
        })
        .then(() => {
          showSnackbar({ message: 'User Created', type: 'success' });
          userForm.resetForm();
          handleNavigateBack(router, ROUTES.USERS.BASE);
        })
        .catch(() => {});
    }
  };

  const userForm = useFormik<UserFormInput>({
    initialValues: formInitialValues,
    validationSchema: addNewUserSchema,
    enableReinitialize: true,
    onSubmit,
  });
  const usersService = new UsersService();

  const {
    data: existingUser,
    isLoading,
    isValidating,
  } = useSWR(
    {
      key: 'getUserById',
      ...router.query,
      keepPreviousData: true,
    },
    () =>
      router.query?.id
        ? usersService.getUserById({ id: router.query.id as string }).then(res => {
            return res.data.userAdvancedById;
          })
        : undefined,
    {
      onSuccess: response => {
        if (!response) {
          return;
        }

        if (response.isFirstTimeLogin) {
          isOnboardingPending.current = true;
        }

        const item: UserFormInput = {
          firstName: response.firstName ?? '',
          lastName: response.lastName ?? '',
          email: response.email ?? '',
          userType: response.userType ?? '',
          roleType:
            (response.roleType as unknown as USER_ROLE) === USER_ROLE.ADMIN
              ? USER_ROLE.SUPER_USER
              : response.roleType ?? '',
          allowAllAdvertisers: response.allowAllAdvertisers || false,
          permissions: {},
          timeZoneName: response.timeZoneName ?? '',
          selectedBrands: [],
        };
        const existingUserPermissions = response.permissions || [];
        for (const permission of existingUserPermissions) {
          const accessLevel: keyof typeof PERMISSION_LEVELS = String(
            permission?.accessLevel || '',
          ) as keyof typeof PERMISSION_LEVELS;
          if (permission?.permissionType === PermissionType.Wallet && accessLevel === AccessLevel.FullAccess) {
            item.permissions[permission.permissionType] = PERMISSION_LEVELS.APPROVAL_ACCESS;
          } else if (
            permission?.permissionType === PermissionType.ReportGeneration &&
            accessLevel === AccessLevel.FullAccess
          ) {
            item.permissions[permission.permissionType] = PERMISSION_LEVELS.FULL_ACCESS_REPORT;
          } else if (permission?.permissionType === PermissionType.PublicApiAccess) {
            item.permissions[permission.permissionType] =
              accessLevel === AccessLevel.FullAccess
                ? PERMISSION_LEVELS.FULL_ACCESS_PUBLIC_KEY
                : PERMISSION_LEVELS.NO_ACCESS;
          } else if (permission?.permissionType) {
            item.permissions[permission.permissionType] = PERMISSION_LEVELS[accessLevel];
          }
        }

        item.selectedBrands = (response.advertiserAccess?.advertisersMapping ?? [])
          .filter((advertiser): advertiser is AdvertiserMappingItem =>
            Boolean(
              advertiser && typeof advertiser === 'object' && 'id' in advertiser && 'advertiserName' in advertiser,
            ),
          )
          .map(advertiser => ({
            id: advertiser.id,
            type: BrandSelectionType.Advertiser as const,
            item: {
              name: advertiser.advertiserName,
              status: true,
            },
          }));

        item.allowAllAdvertisers = response.allowAllAdvertisers || false;
        setFormInitialValues(item);
      },
    },
  );

  useEffect(() => {
    if (router.query.id || !router.query.pageType) {
      return;
    }

    const userType = router.query.pageType as string;
    const userRole = userType === UserType.Advertiser ? USER_ROLE.SUPER_USER : USER_ROLE.BASIC_USER;
    const per: PERMISSIONS = {};
    Object.keys(userType === UserType.Advertiser ? advertiser_permissions : publisher_permissions).forEach(key => {
      if (userRole === USER_ROLE.SUPER_USER) {
        per[key as PermissionType] = PERMISSION_LEVELS.FULL_ACCESS;
      } else if (userRole === USER_ROLE.BASIC_USER) {
        per[key as PermissionType] = PERMISSION_LEVELS.VIEW_ONLY;
      }
    });
    per[PermissionType.ApprovalRequests] = PERMISSION_LEVELS.NO_ACCESS;
    per[PermissionType.ReportGeneration] = PERMISSION_LEVELS.CAMPAIGN_LEVEL;
    per[PermissionType.InsightDashboard] = PERMISSION_LEVELS.NO_ACCESS;
    per[PermissionType.YieldManagement] = PERMISSION_LEVELS.NO_ACCESS;
    per[PermissionType.PublicApiAccess] = PERMISSION_LEVELS.NO_ACCESS;
    per[PermissionType.Wallet] = PERMISSION_LEVELS.MANAGE_WALLET;
    per[PermissionType.OffsiteIntegrations] = PERMISSION_LEVELS.NO_ACCESS;
    per[PermissionType.OffsiteCampaigns] = PERMISSION_LEVELS.NO_ACCESS;
    per[PermissionType.OffsiteFee] = PERMISSION_LEVELS.NO_ACCESS;
    per[PermissionType.OffsiteBilling] = PERMISSION_LEVELS.NO_ACCESS;
    setFormInitialValues(prev => ({
      ...prev,
      userType,
      roleType: userRole,
      permissions: per,
    }));
  }, [router.query.id, router.query.pageType]);

  const pageTitle = isEditForm
    ? existingUser
      ? `${existingUser?.firstName} ${existingUser?.lastName}`
      : 'Edit User'
    : 'Add New User';

  return (
    <FormikProvider value={userForm}>
      <form className={styles.container} id="user_form" onSubmit={userForm.handleSubmit} noValidate>
        <PageHeader
          title={pageTitle}
          sticky
          loading={isLoading || isValidating}
          description={
            isEditForm
              ? 'Configure user and set their access, brand permissions, and role'
              : 'Invite a new user and set their access, brand permissions, and role'
          }
          onBack={() => router.back()}
          breadcrumbs={[{ label: 'Users', href: ROUTES.USERS.BASE }, { label: pageTitle }]}
          actions={
            <div className={styles.actions_container}>
              <Button data-testid="cancel-button" type="button" variant="secondary" onClick={() => router.back()}>
                Cancel
              </Button>
              {hasFullAccess && (
                <Button
                  data-testid={isEditForm ? 'user-update-button' : 'user-submit-button'}
                  variant="primary"
                  type="submit"
                  size="small"
                  disabled={!userForm.dirty}
                >
                  {isEditForm ? 'Update User' : 'Create User'}
                </Button>
              )}
            </div>
          }
        />

        <UserProfileForm isOnboardingPending={isOnboardingPending.current} />
        <UserAccountForm />

        {userForm.values.userType && <UserRolesPermissions />}

        {isSameUser && isPublicAPIFeatureEnabled && <UserApiKeyComponent />}
      </form>
    </FormikProvider>
  );
};

UserForm.getLayout = page => {
  return <InternalLayout head={{ title: 'User Management' }}>{page}</InternalLayout>;
};

export default UserForm;
