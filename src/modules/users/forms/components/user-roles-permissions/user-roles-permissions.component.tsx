import { SectionCard, Select, Typography, carterColors } from 'carter-dsl';
import { useFormikContext } from 'formik';
import { useMemo, type CSSProperties } from 'react';
import { useRouter } from 'next/router';
import { PermissionType, UserType } from 'types';
import { PERMISSION_LEVELS, USER_ROLE } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { UserPlusIcon } from '@/lib/icons';
import { UserFormInput } from '../../helper/user-form.helper';
import {
  advertiser_permissions,
  applyCreativeTemplateSideEffect,
  filterPermissionRows,
  getCreativeTemplateOptions,
  getCustomPermissionSelectOptions,
  getPermissionRowsForUserType,
  getRoleTestId,
  PERMISSIONS,
  ROLE_COLUMNS,
  ROLE_DESCRIPTIONS,
} from '../../helper/user-roles-permissions.helper';
import styles from './user-roles-permissions.module.scss';

const UserRolesPermissions = () => {
  const { query } = useRouter();
  const { values, setFieldValue } = useFormikContext<UserFormInput>();
  const { user: loggedInUser, permission: userPermission, isAdvertiser, isLoadingPermission = true } = useUser();
  const { enableAPIExpose, showYieldManagementPermission, showLookerTab, enableSocialCampaign } = useConfigs();
  const { enableOffsiteWallet } = useFeatureFlag();
  const { platformScope } = useAccountFeatures();

  const isSameUser = query?.id === loggedInUser?.id;
  const hasEditPermission = !!userPermission?.USER_MANAGEMENT.fullAccess && !isSameUser;
  const disabled = !hasEditPermission;

  const selectedRole = (values.roleType as USER_ROLE) || null;
  const permissions = (values.permissions || {}) as PERMISSIONS;
  const userType = values.userType;

  const isYieldManagementEnabled = isAdvertiser
    ? showYieldManagementPermission?.showAdvertiser
    : showYieldManagementPermission?.showPublisher;

  const rows = useMemo(() => {
    if (!userType) return [];

    const baseRows = getPermissionRowsForUserType(userType);
    return filterPermissionRows(baseRows, {
      isYieldManagementEnabled: !!isYieldManagementEnabled,
      enableAPIExpose,
      isAdvertiser: !!isAdvertiser,
      platformScopeOffsite: !!platformScope.offsite,
      hasOffsiteCampaignAccess: !userPermission?.OFFSITE_CAMPAIGNS?.noAccess,
      enableSocialCampaign: !!(isAdvertiser
        ? enableSocialCampaign?.showAdvertiser
        : enableSocialCampaign?.showPublisher),
      enableOffsiteWallet,
      hideInsightsForCug: !!(
        showLookerTab?.isCugRolloutAdvertisers &&
        userPermission?.INSIGHT_DASHBOARD?.noAccess &&
        isAdvertiser
      ),
    });
  }, [
    userType,
    isYieldManagementEnabled,
    enableAPIExpose,
    isAdvertiser,
    platformScope.offsite,
    userPermission,
    enableSocialCampaign,
    enableOffsiteWallet,
    showLookerTab,
  ]);

  const selectedIndex = Math.max(
    ROLE_COLUMNS.findIndex(column => column.role === selectedRole),
    0,
  );

  const handleRoleChange = (role: USER_ROLE) => {
    if (disabled) return;
    setFieldValue('roleType', role);
    setFieldValue('permissions', { ...permissions });
  };

  const handleCustomPermissionSelect = (option: PERMISSION_LEVELS, key: PermissionType) => {
    const next = applyCreativeTemplateSideEffect(permissions, key, option);
    setFieldValue('roleType', USER_ROLE.CUSTOM_USER);
    setFieldValue('permissions', next);
  };

  const getCustomOptions = (permissionType: PermissionType, fallback: PERMISSION_LEVELS[]) => {
    if (permissionType === PermissionType.CreativeTemplate) {
      return getCreativeTemplateOptions(permissions, userPermission);
    }
    return fallback;
  };

  const getCustomSelectedValue = (permissionType: PermissionType): PERMISSION_LEVELS => {
    if (
      permissionType === PermissionType.ReportGeneration &&
      selectedRole !== USER_ROLE.CUSTOM_USER &&
      userType !== UserType.Publisher
    ) {
      return advertiser_permissions[PermissionType.ReportGeneration] as PERMISSION_LEVELS;
    }
    return (permissions[permissionType] as PERMISSION_LEVELS) || PERMISSION_LEVELS.NO_ACCESS;
  };

  if (isLoadingPermission || !userType) {
    return null;
  }

  const isCustomSelected = selectedRole === USER_ROLE.CUSTOM_USER;

  return (
    <SectionCard icon={<UserPlusIcon size={24} />} label="Roles and Permissions">
      <div className={styles.matrix}>
        <div className={styles.labels_column}>
          <div className={styles.labels_header}>
            <Typography as="span" variant="body-strong" color={carterColors['text-primary']}>
              User Role
            </Typography>
            <Typography as="span" variant="body-medium" color={carterColors['text-secondary']}>
              Access level for each feature
            </Typography>
          </div>
          <div className={styles.rows}>
            {rows.map(row => {
              const labelTestId =
                row.permissionType === PermissionType.Wallet
                  ? 'user-wallet-access-option'
                  : row.permissionType === PermissionType.InsightDashboard
                  ? 'user-insights-access-option'
                  : 'user-access-permission-label';

              return (
                <div key={row.permissionType} className={styles.row_cell} data-testid={labelTestId}>
                  <Typography as="span" variant="body-medium" color={carterColors['text-primary']}>
                    {row.label}
                  </Typography>
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.roles_track} style={{ '--selected-index': selectedIndex } as CSSProperties}>
          <div className={styles.selection_highlight} aria-hidden>
            <div className={styles.selection_header}>
              <Typography as="span" variant="body-strong">
                {ROLE_COLUMNS[selectedIndex]?.label}
              </Typography>
              <Typography as="span" variant="body-medium">
                {ROLE_DESCRIPTIONS[ROLE_COLUMNS[selectedIndex]?.role ?? USER_ROLE.BASIC_USER]}
              </Typography>
            </div>
          </div>

          {ROLE_COLUMNS.map(column => {
            const isSelected = selectedRole === column.role;
            const isCustomColumn = column.role === USER_ROLE.CUSTOM_USER;

            return (
              <div key={column.role} className={styles.role_column} data-selected={isSelected} data-disabled={disabled}>
                <button
                  type="button"
                  className={styles.role_header}
                  data-selected={isSelected}
                  data-disabled={disabled}
                  data-testid={getRoleTestId(column.label)}
                  disabled={disabled}
                  onClick={() => handleRoleChange(column.role)}
                >
                  <Typography
                    as="span"
                    variant="body-strong"
                    color={isSelected ? carterColors['neutral-0'] : carterColors['text-primary']}
                  >
                    {column.label}
                  </Typography>
                  <Typography
                    as="span"
                    variant="body-medium"
                    color={isSelected ? carterColors['neutral-100'] : carterColors['text-secondary']}
                  >
                    {ROLE_DESCRIPTIONS[column.role]}
                  </Typography>
                </button>

                <div className={styles.rows}>
                  {rows.map(row => {
                    if (isCustomColumn) {
                      const options = getCustomOptions(row.permissionType, row.customOptions);
                      const selectOptions = getCustomPermissionSelectOptions(
                        options,
                        row.permissionType,
                        userPermission,
                      );
                      const selectedValue = getCustomSelectedValue(row.permissionType);
                      const selectDisabled = disabled || !isCustomSelected;

                      return (
                        <div
                          key={row.permissionType}
                          className={styles.row_cell}
                          data-testid="user-access-permission"
                          data-custom-active={isCustomSelected}
                        >
                          <div className={styles.custom_select_wrap} data-active={isCustomSelected && !disabled}>
                            <Select
                              type="single"
                              value={selectedValue}
                              knownOptions={[{ label: selectedValue, value: selectedValue }]}
                              disabled={selectDisabled}
                              readOnly
                              inputClassName={styles.select_input}
                              onValueChange={value => {
                                const selected = selectOptions.find(option => option.value === value);
                                if (!selected || selected.disabled) return;
                                handleCustomPermissionSelect(value as PERMISSION_LEVELS, row.permissionType);
                              }}
                              list={
                                {
                                  options: selectOptions,
                                  totalCount: selectOptions.length,
                                  loading: false,
                                } as never
                              }
                            />
                          </div>
                        </div>
                      );
                    }

                    const value = column.role === USER_ROLE.BASIC_USER ? row.standard : row.admin;

                    return (
                      <div key={row.permissionType} className={styles.row_cell} data-testid="user-access-permission">
                        <Typography as="span" variant="body-medium" color={carterColors['text-secondary']} truncate>
                          {value}
                        </Typography>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SectionCard>
  );
};

export default UserRolesPermissions;
