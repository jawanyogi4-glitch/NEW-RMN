import React, { useEffect, useRef, useState } from 'react';
import { CopyIcon } from 'lucide-react';
import { FormikProvider, useFormik } from 'formik';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { isEqual } from 'lodash';
import { Button as CarterButton } from 'shyftlabs-dsl';

import { AccessLevel, PermissionType } from 'types';
import { Grid } from '@/lib/material-ui';
import PageHeader from '@/components/page-header/page-header.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { addNewUserSchema } from '@/common/schemas.yup';
import {
  API_KEY_COPY_WARNING,
  FallbackRole,
  PERMISSION_LEVELS,
  PERMISSION_SCOPES,
  USER_ROLE,
  USER_TYPE,
} from '@/common/constants';
import RolesPermissionsComponent, {
  advertiser_permissions,
  publisher_permissions,
} from '@/components/roles-permissions-component/roles-permissions.component';
import UsersService from '@/services/users/users.service';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useUser from '@/contexts/user-data/user-data.hook';
import { NextPageWithLayout } from '@/types/common';
import ROUTES from '@/common/routes';
import logger from '@/common/logger';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import { getRoles } from '@/components/roles-permissions-component/roles.helper';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { convertBrandSelectionToBackendFormat } from '@/components/brand-selection';
import { BrandSelectionOption, BrandSelectionType } from '@/components/brand-selection/brand-selection.types';
import styles from '../styles/user-form.module.scss';
import UserProfileForm from '../components/form/user-profile-form/user-profile-form.component';
import { UserFormInput } from '../helper/user-form.helper';
import UserAccountForm from '../components/form/user-account-form/user-account-form.component';

const UserForm: NextPageWithLayout = () => {
  const { enableAPIExpose } = useFeatureFlag();
  const [editValues, setEditValues] = useState({});
  const [keyVal, setKeyVal] = useState<string>();
  const { showAlert } = useAlert();
  const { user: loggedInUser, permission: currentPermissions, refetchUser } = useUser();
  const router = useRouter();
  const sameUser = router.query?.id === loggedInUser?.id;
  const isOnboardingPending = useRef<boolean>(false);
  const hasEditPermission = currentPermissions?.USER_MANAGEMENT.fullAccess && !sameUser;
  const hasFullAccess = currentPermissions?.USER_MANAGEMENT.fullAccess;

  const showPublicAPIFeature = enableAPIExpose && currentPermissions?.PUBLIC_API_ACCESS?.fullAccess;

  const onSubmit = (values: any) => {
    const accountId = loggedInUser?.accountId;
    const user = { ...values, accountId };

    // Use new brand selection format
    const brandSelectionResult = convertBrandSelectionToBackendFormat(user.selectedBrands || []);
    const advertiserAccess =
      brandSelectionResult.advertiserAccess.length > 0 ? brandSelectionResult.advertiserAccess : null;

    const permissions = Object.keys(user.permissions).map(key => {
      const permission = user.permissions[key] as string;
      return {
        accessLevel: PERMISSION_SCOPES[permission],
        permissionType: key,
      };
    });

    if (permissions) {
      user.permissions = permissions?.length
        ? permissions.map(permission => ({
            ...permission,
            accessLevel: permission.accessLevel ? permission.accessLevel : FallbackRole[user.roleType],
          }))
        : null;
    }

    user.advertiserAccess = advertiserAccess;

    if (user.userType === USER_TYPE.ADVERTISER) {
      user.allowAllAdvertisers = false;
    } else if (user.userType === USER_TYPE.PUBLISHER) {
      if (user.allowAllAdvertisers) {
        user.advertiserAccess = null;
      }
    }

    const userId: string = router.query.id as string;

    if (user.roleType !== USER_ROLE.CUSTOM_USER) {
      user.permissions = getRoles(user);
    }
    if (user.userType === USER_TYPE.ADVERTISER && user.roleType === USER_ROLE.CUSTOM_USER) {
      user.permissions = user.permissions.filter((item: any) =>
        [
          PermissionType.AllAdvertiserCampaigns,
          PermissionType.ReportGeneration,
          PermissionType.UserManagement,
          PermissionType.Wallet,
          PermissionType.InsightDashboard,
          PermissionType.PublicApiAccess,
          PermissionType.OffsiteCampaigns,
        ].includes(item?.permissionType),
      );
    }

    if (userId) {
      if (sameUser) {
        usersService
          .updateSelfUser(userId, user)
          .then(() => {
            showAlert('User Updated', AlertVariant.SUCCESS, 'user-update-success-message');
            refetchUser();
            router.push(ROUTES.USERS.BASE);
          })

          .catch(() => {
            showAlert('User Update Failed', AlertVariant.ERROR);
          });
      } else {
        usersService
          .updateUser(userId, user)
          .then(() => {
            showAlert('User Updated', AlertVariant.SUCCESS, 'user-update-success-message');
            router.push(ROUTES.USERS.BASE);
          })
          .catch(() => {});
      }
    } else {
      usersService
        .createUser(user)
        .then(() => {
          showAlert('User Created', AlertVariant.SUCCESS);
          userForm.resetForm();
          router.push(ROUTES.USERS.BASE);
        })
        .catch(() => {});
    }
  };

  const userForm = useFormik<UserFormInput>({
    initialValues: {
      firstName: '',
      lastName: '',
      email: '',
      timeZoneName: '',
      userType: '',
      selectedBrands: [] as BrandSelectionOption[],
      roleType: '',
      permissions: {},
      allowAllAdvertisers: false,
    },
    validationSchema: addNewUserSchema,
    enableReinitialize: true,
    onSubmit,
  });
  const usersService = new UsersService();

  const { data: existingUser } = useSWR(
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
        if (response?.isFirstTimeLogin) {
          isOnboardingPending.current = true;
        }
      },
    },
  );

  useEffect(() => {
    if (existingUser) {
      const item: any = {
        firstName: existingUser.firstName,
        lastName: existingUser.lastName,
        email: existingUser.email,
        userType: existingUser.userType?.toLowerCase(),
        roleType:
          (existingUser.roleType as unknown as USER_ROLE) === USER_ROLE.ADMIN
            ? USER_ROLE.SUPER_USER
            : existingUser.roleType,
        allowAllAdvertisers: existingUser.allowAllAdvertisers || false,
        permissions: {},
        timeZoneName: existingUser.timeZoneName,
      };
      const existingUserPermissions = existingUser.permissions || [];
      for (let i = 0; i < existingUserPermissions.length; i += 1) {
        const permission = existingUserPermissions[i];
        const accessLevel: keyof typeof PERMISSION_LEVELS = String(
          permission?.accessLevel || '',
        ) as keyof typeof PERMISSION_LEVELS;
        if (permission?.permissionType === PermissionType.Wallet && accessLevel === AccessLevel.FullAccess) {
          item.permissions[permission?.permissionType as string] = PERMISSION_LEVELS.APPROVAL_ACCESS;
        } else if (
          permission?.permissionType === PermissionType.ReportGeneration &&
          accessLevel === AccessLevel.FullAccess
        ) {
          item.permissions[permission?.permissionType as string] = PERMISSION_LEVELS.FULL_ACCESS_REPORT;
        } else if (permission?.permissionType === PermissionType.PublicApiAccess) {
          item.permissions[permission?.permissionType as string] =
            accessLevel === AccessLevel.FullAccess ? 'Full Access' : PERMISSION_LEVELS.NO_ACCESS;
        } else {
          item.permissions[permission?.permissionType as string] = PERMISSION_LEVELS[accessLevel];
        }
      }

      // Convert existing advertiser access to brand selection format
      item.selectedBrands =
        existingUser.advertiserAccess?.advertisersMapping?.map((advertiser: any) => ({
          id: advertiser.id,
          type: BrandSelectionType.Advertiser,
          item: {
            id: advertiser.id,
            name: advertiser.advertiserName,
            status: true, // Assume active since it's selected
          },
        })) || [];

      item.allowAllAdvertisers = existingUser.allowAllAdvertisers || false;
      userForm.setValues(item);
      setEditValues(item);
    } else if (router.query) {
      // const defaultTimezone = timezoneList?.timezones.content.find(item => item?.timeZoneName?.includes('Los'));
      // const timeZone: any = { ...(defaultTimezone && { timeZoneName: defaultTimezone }) };
      const userType = router.query.pageType as string;
      const userRole = userType === USER_TYPE.ADVERTISER ? USER_ROLE.SUPER_USER : USER_ROLE.BASIC_USER;
      const per: Record<string, PERMISSION_LEVELS> = {};
      Object.keys(userType === USER_TYPE.ADVERTISER ? advertiser_permissions : publisher_permissions).forEach(key => {
        if (userRole === USER_ROLE.SUPER_USER) {
          per[key] = PERMISSION_LEVELS.FULL_ACCESS;
        } else if (userRole === USER_ROLE.BASIC_USER) {
          per[key] = PERMISSION_LEVELS.VIEW_ONLY;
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
      userForm.setValues(prev => ({
        ...prev,
        userType,
        roleType: userRole,
        permissions: per,
      }));
    }
  }, [existingUser, router.query]);

  // Note: handleOptionChange removed - now handled by BrandSelection component

  const handlePermissionUpdate = (role: USER_ROLE, permissions: any) => {
    userForm.setFieldValue('permissions', permissions);
    userForm.setFieldValue('roleType', role);
  };

  const copyAndSecure = async () => {
    try {
      if (keyVal) {
        await navigator.clipboard.writeText(keyVal);
        showAlert('API key has been successfully copied', AlertVariant.INFO);
      }
    } catch (error) {
      logger.error('Failed to copy text to clipboard:', error);
    }
  };

  const handleRegenerate = async () => {
    try {
      setKeyVal(undefined);
      const response = await usersService.generateApiKey();
      if (response?.generateApiKey) {
        setKeyVal(response?.generateApiKey);
        showAlert('Your API key has been generated successfully', AlertVariant.INFO);
      } else {
        showAlert('Your API key has been generation failed', AlertVariant.ERROR);
      }
    } catch (error: any) {
      const backendMessage = error?.graphQLErrors?.[0]?.message;
      showAlert(backendMessage || 'Your API key has been generation failed', AlertVariant.ERROR);
    }
  };

  const handleInvalidate = async () => {
    try {
      await usersService.invalidateApiKey();
      setKeyVal(undefined);
      showAlert('All API key(s) have been invalidated successfully and are no longer active', AlertVariant.INFO);
    } catch (_error) {
      showAlert('API Key Invalidation Failed', AlertVariant.ERROR);
    }
  };

  return (
    <FormikProvider value={userForm}>
      <form id="user_form" onSubmit={userForm.handleSubmit}>
        <PageHeader
          title={
            router.query.id
              ? existingUser
                ? `${existingUser?.firstName} ${existingUser?.lastName}`
                : 'Edit User'
              : 'Add New User'
          }
          ActionComponent={() => (
            <div className={styles.form_action}>
              <CarterButton
                data-testid="cancel-button"
                onClick={() => {
                  router.back();
                }}
                size="small"
                variant="text-only"
                type="button"
                label="Cancel"
              />
              {hasFullAccess && (
                <CarterButton
                  data-testid={router.query.id ? 'user-update-button' : 'user-submit-button'}
                  variant="primary"
                  type="submit"
                  size="small"
                  label={router.query.id ? 'Update User' : 'Create User'}
                  disabled={
                    (router.query.id && isEqual(userForm.values, editValues)) || !userForm.isValid || !userForm.dirty
                  }
                />
              )}
            </div>
          )}
        />
        <div className={styles.container}>
          <section className={styles.section}>
            <UserProfileForm isOnboardingPending={isOnboardingPending.current} />
            <UserAccountForm />
          </section>
          {userForm.values.userType && (
            <div className={styles.input_wrapper}>
              <p className={styles.title}> Roles and Permissions </p>
              <div className={styles.input_container}>
                <RolesPermissionsComponent
                  userType={userForm.values.userType}
                  onUpdatePermissions={handlePermissionUpdate}
                  defaultRole={userForm.values.roleType as USER_ROLE}
                  defaultPermissions={userForm.values.permissions}
                  disabled={!hasEditPermission}
                />
              </div>
            </div>
          )}

          {sameUser && showPublicAPIFeature && (
            <section className={styles.self_section}>
              <Grid item xs={12}>
                <p className={styles.title}>Public API Key</p>
                <Grid item xs={12}>
                  <p className={styles.key_title}>Generate Public API Key</p>
                  <CarterButton variant="primary" onClick={handleRegenerate} label="Generate Key" size="small" />
                  {!!keyVal && (
                    <WarningBar
                      label={API_KEY_COPY_WARNING}
                      containerClass={styles.copy_warning}
                      ActionIcon={CopyIcon}
                      onCloseClick={copyAndSecure}
                    />
                  )}
                </Grid>

                <Grid item xs={12}>
                  <p className={styles.key_title}>Disable Public API Keys</p>
                  <CarterButton
                    variant="danger"
                    label="Disable All Keys"
                    onClick={handleInvalidate}
                    size="small"
                    className={styles.danger_button}
                  />
                </Grid>
              </Grid>
            </section>
          )}
        </div>
      </form>
    </FormikProvider>
  );
};

UserForm.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default UserForm;
