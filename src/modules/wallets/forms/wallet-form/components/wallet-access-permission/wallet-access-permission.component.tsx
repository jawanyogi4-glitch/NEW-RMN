import { useEffect, useRef, useState } from 'react';
import { Drawer, RadioGroup, SectionCard, Select } from 'carter-dsl';
import { useFormikContext } from 'formik';
import { useRouter } from 'next/router';
import unionBy from 'lodash/unionBy';
import { UserGroup, Wallet, WalletKind, WalletType } from 'types';
import { LockIcon, SearchIcon } from '@/lib/icons';
import useUser from '@/contexts/user-data/user-data.hook';
import { WalletEnums } from '@/modules/wallets/common/wallet.common';
import TeamDetailsDrawer from '@/modules/wallets/wallet/components/team-details-drawer/team-details-drawer.component';
import {
  getAdvertiserInitialFiltersForWalletForm,
  useAdvertiserListForDropdown,
  useGroupListForDropDown,
  useParentCompanyListForDropDown,
  WALLET_TYPE_OPTIONS,
  WalletFormInput,
} from '../../helper/wallet-form.helper';
import styles from './wallet-access-permission.module.scss';

type WalletAccessPermissionProps = {
  wallet?: Wallet;
};

const ACCESS_OPTIONS = [
  { value: 'true', label: 'Allow access to all users' },
  { value: 'false', label: 'Limited access to individual users' },
];

const WalletAccessPermission = ({ wallet }: WalletAccessPermissionProps) => {
  const router = useRouter();
  const isEditForm = !!router.query.id;
  const { isAdvertiser, user, isLoading: isLoadingUser, isPublisher } = useUser();
  const { setFieldValue, setValues, touched, errors, values } = useFormikContext<WalletFormInput>();
  const showTeamLimiting = values.kind !== WalletKind.Offsite;

  const selectedUserGroup = useRef<UserGroup | null>(null);
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);

  const handleSeeAllClick = (group: UserGroup) => {
    selectedUserGroup.current = group;
    setIsDrawerVisible(true);
  };

  const handleDrawerClose = () => {
    setIsDrawerVisible(false);
  };

  const {
    isLoading: isLoadingAdvertisers,
    list: advertiserList,
    hasNextPage: hasNextAdvertiserPage,
    totalCount: advertiserTotalCount,
    handleSearch: handleAdvertiserSearch,
    handleScroll: handleAdvertiserScroll,
    handleFilters: handleAdvertiserFilter,
  } = useAdvertiserListForDropdown({
    invokeAPI: values.type !== WalletType.Open,
    initialFilters: getAdvertiserInitialFiltersForWalletForm(user),
  });

  const {
    isLoading: isLoadingParentCompany,
    list: parentCompanyList,
    hasNextPage: hasParentCompanyNextPage,
    totalCount: parentCompanyTotalCount,
    handleScroll: handleParentListScroll,
    handleSearch: handleParentListSearch,
  } = useParentCompanyListForDropDown({
    invokeAPI: !isLoadingUser && values.type === WalletType.ParentLevel && !isAdvertiser,
  });

  const {
    columns: teamColumns,
    isLoading: isTeamLoading,
    groupList,
    totalCount: teamTotalCount,
    handleScroll: handleScrollForUserGroup,
    handleSearch: handleSearchForUserGroup,
  } = useGroupListForDropDown({
    invokeAPI: showTeamLimiting && !values.allowAllUserGroups,
    handleSeeAllClick,
  });

  const handleTeamsChange = (ids: string[]) => {
    const knownTeams = unionBy(values.userGroupIdList ?? [], groupList, 'id');
    setFieldValue(
      'userGroupIdList',
      knownTeams.filter(item => ids.includes(String(item.id))),
    );
  };

  const handleAdvertiserChange = (id: string) => {
    const knownAdvertisers = unionBy(values.advertiserId ?? [], advertiserList, 'id');
    const selected = knownAdvertisers.find(item => String(item.id) === id);
    setFieldValue('advertiserId', selected ? [selected] : []);
  };

  const handleParentCompanyChange = (id: string) => {
    const knownParents = unionBy(values.parentCompanyId ?? [], parentCompanyList, 'id');
    const selected = knownParents.find(item => String(item.id) === id);
    const parentCompanyId = selected ? [selected] : [];

    setValues(prev => ({
      ...prev,
      parentCompanyId,
      parentLevelAdvertiserIds: [],
    }));
    handleAdvertiserFilter(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        parentCompanyIds: selected?.id ? [selected.id] : undefined,
      },
    }));
  };

  const isAdvertiserActionableForParentLevel = (item: { id?: string | number }) => {
    return wallet?.parentLevelAdvertisersMapping
      ? !wallet.parentLevelAdvertisersMapping.some(
          parentAdvertiserItem => String(parentAdvertiserItem.id) === String(item?.id),
        )
      : true;
  };

  const handleParentLevelAdvertisersChange = (ids: string[]) => {
    // Mapping advertisers may have numeric ids while dropdown advertisers use string ids;
    // normalize so unionBy can dedupe correctly and locked selections aren't duplicated.
    const normalizeAdvertiser = <T extends { id?: string | number }>(item: T) => ({
      ...item,
      id: String(item.id),
    });
    const knownAdvertisers = unionBy(
      (values.parentLevelAdvertiserIds ?? []).map(normalizeAdvertiser),
      advertiserList.map(normalizeAdvertiser),
      'id',
    );
    const lockedAdvertisers = (values.parentLevelAdvertiserIds ?? [])
      .filter(item => !isAdvertiserActionableForParentLevel(item))
      .map(normalizeAdvertiser);
    const selectedAdvertisers = knownAdvertisers.filter(item => ids.includes(item.id));
    setFieldValue('parentLevelAdvertiserIds', unionBy(selectedAdvertisers, lockedAdvertisers, 'id'));
  };

  const advertiserSelectOptions = advertiserList.map(item => ({
    value: String(item.id),
    label: item.name ?? String(item.id),
  }));

  const parentLevelAdvertiserSelectOptions = advertiserList.map(item => ({
    value: String(item.id),
    label: item.name ?? String(item.id),
    disabled: !isAdvertiserActionableForParentLevel(item),
  }));

  const knownAdvertiserOptions = (values.advertiserId ?? []).map(item => ({
    value: String(item.id),
    label: item.name ?? String(item.id),
  }));

  const knownParentLevelAdvertiserOptions = (values.parentLevelAdvertiserIds ?? []).map(item => ({
    value: String(item.id),
    label: item.name ?? String(item.id),
    disabled: !isAdvertiserActionableForParentLevel(item),
  }));

  const parentCompanySelectOptions = parentCompanyList.map(item => ({
    value: String(item.id),
    label: item.name ?? String(item.id),
  }));

  const knownParentCompanyOptions = (values.parentCompanyId ?? []).map(item => ({
    value: String(item.id),
    label: item.name ?? String(item.id),
  }));

  useEffect(() => {
    if (values.type === WalletType.ParentLevel && values.parentCompanyId?.[0]?.id) {
      handleAdvertiserFilter(prev => ({
        ...prev,
        filters: {
          ...prev.filters,
          parentCompanyIds: [values.parentCompanyId![0].id],
        },
      }));
    }
  }, [values.parentCompanyId?.[0]?.id, values.type, handleAdvertiserFilter]);

  const walletTypeOptions = WALLET_TYPE_OPTIONS.map(option => ({
    value: option.value,
    label: option.label,
  }));

  return (
    <>
      <SectionCard icon={<LockIcon size={24} />} label="Access and Permission">
        <div className={`${styles.section_fields} ${styles.access_form_wrapper}`}>
          {isPublisher && (
            <RadioGroup
              name="type"
              label={{ label: 'Wallet Type', required: true, tooltip: WalletEnums.WALLET_TYPE_TOOLTIP }}
              orientation="horizontal"
              variant="flat"
              className={styles.radio_group}
              value={values.type as string}
              options={walletTypeOptions}
              disabled={isEditForm}
              onValueChange={value => {
                handleAdvertiserFilter(prev => ({
                  ...prev,
                  page: 1,
                  filters: {
                    ...prev.filters,
                    parentCompanyIds: undefined,
                  },
                }));
                setValues(preValues => ({
                  ...preValues,
                  type: value as WalletType,
                  parentLevelAdvertiserIds: [],
                  advertiserId: [],
                  parentCompanyId: [],
                }));
              }}
              validationState={touched.type && errors.type ? 'error' : 'none'}
              helperText={touched.type && errors.type ? String(errors.type) : undefined}
            />
          )}

          {values.type === WalletType.ParentLevel && (
            <>
              <Select
                type="single"
                label={{ label: 'Parent Advertiser', required: true }}
                placeholder="Search for Parent Advertiser"
                leadingIcon={<SearchIcon size={16} />}
                disabled={isEditForm}
                value={values.parentCompanyId?.[0]?.id ? String(values.parentCompanyId[0].id) : ''}
                knownOptions={knownParentCompanyOptions}
                onValueChange={handleParentCompanyChange}
                validationState={touched.parentCompanyId && errors.parentCompanyId ? 'error' : 'none'}
                helperText={
                  touched.parentCompanyId && errors.parentCompanyId ? String(errors.parentCompanyId) : undefined
                }
                // carter-dsl: SelectList conflicts with HTMLInputElement.list on TextFieldProps
                list={
                  {
                    options: parentCompanySelectOptions,
                    totalCount: parentCompanyTotalCount || parentCompanyList.length,
                    loading: isLoadingParentCompany,
                    onSearch: handleParentListSearch,
                    onLoadMore: hasParentCompanyNextPage ? handleParentListScroll : undefined,
                  } as never
                }
              />

              <Select
                type="multi"
                label={{ label: 'Advertisers', required: true }}
                placeholder="Search Advertisers"
                leadingIcon={<SearchIcon size={16} />}
                disabled={!values.parentCompanyId?.length}
                value={(values.parentLevelAdvertiserIds ?? []).map(item => String(item.id))}
                knownOptions={knownParentLevelAdvertiserOptions}
                onValueChange={handleParentLevelAdvertisersChange}
                validationState={
                  touched.parentLevelAdvertiserIds && errors.parentLevelAdvertiserIds ? 'error' : 'none'
                }
                helperText={
                  touched.parentLevelAdvertiserIds && errors.parentLevelAdvertiserIds
                    ? String(errors.parentLevelAdvertiserIds)
                    : undefined
                }
                // carter-dsl: SelectList conflicts with HTMLInputElement.list on TextFieldProps
                list={
                  {
                    options: parentLevelAdvertiserSelectOptions,
                    totalCount: advertiserTotalCount || advertiserList.length,
                    loading: isLoadingAdvertisers,
                    onSearch: handleAdvertiserSearch,
                    onLoadMore: hasNextAdvertiserPage ? handleAdvertiserScroll : undefined,
                  } as never
                }
              />
            </>
          )}

          {values.type === WalletType.AdvertiserSpecific && (
            <Select
              type="single"
              label={{ label: 'Advertiser', required: true }}
              placeholder="Search Advertiser"
              leadingIcon={<SearchIcon size={16} />}
              disabled={isEditForm}
              value={values.advertiserId?.[0]?.id ? String(values.advertiserId[0].id) : ''}
              knownOptions={knownAdvertiserOptions}
              onValueChange={handleAdvertiserChange}
              validationState={touched.advertiserId && errors.advertiserId ? 'error' : 'none'}
              helperText={touched.advertiserId && errors.advertiserId ? String(errors.advertiserId) : undefined}
              // carter-dsl: SelectList conflicts with HTMLInputElement.list on TextFieldProps
              list={
                {
                  options: advertiserSelectOptions,
                  totalCount: advertiserTotalCount || advertiserList.length,
                  loading: isLoadingAdvertisers,
                  onSearch: handleAdvertiserSearch,
                  onLoadMore: hasNextAdvertiserPage ? handleAdvertiserScroll : undefined,
                } as never
              }
            />
          )}

          {showTeamLimiting && (
            <div className={styles.access_section}>
              <RadioGroup
                name="allowAllUserGroups"
                label={{
                  label: 'Limiting access',
                  required: true,
                  tooltip: WalletEnums.WALLET_LIMIT_TOOLTIP,
                }}
                orientation="horizontal"
                variant="flat"
                className={styles.radio_group}
                value={String(values.allowAllUserGroups)}
                options={ACCESS_OPTIONS}
                onValueChange={value => {
                  setValues(preValues => ({
                    ...preValues,
                    allowAllUserGroups: value === 'true',
                    userGroupIdList: [],
                  }));
                }}
                validationState={touched.allowAllUserGroups && errors.allowAllUserGroups ? 'error' : 'none'}
                helperText={
                  touched.allowAllUserGroups && errors.allowAllUserGroups
                    ? String(errors.allowAllUserGroups)
                    : undefined
                }
              />

              {!values.allowAllUserGroups && (
                <Select
                  type="table"
                  label={{ label: 'Teams', required: true }}
                  placeholder="Search For Teams"
                  leadingIcon={<SearchIcon size={16} />}
                  value={(values.userGroupIdList ?? []).map(item => String(item.id))}
                  onValueChange={handleTeamsChange}
                  knownData={values.userGroupIdList ?? []}
                  validationState={touched.userGroupIdList && errors.userGroupIdList ? 'error' : 'none'}
                  helperText={
                    touched.userGroupIdList && errors.userGroupIdList ? String(errors.userGroupIdList) : undefined
                  }
                  table={{
                    columns: teamColumns,
                    data: groupList,
                    getRowId: row => String(row.id),
                    getRowLabel: row => row.name ?? String(row.id),
                    totalCount: teamTotalCount || groupList.length,
                    loading: isTeamLoading,
                    enableRowSelection: true,
                    onSearch: handleSearchForUserGroup,
                    onLoadMore: handleScrollForUserGroup,
                  }}
                />
              )}
            </div>
          )}
        </div>
      </SectionCard>

      <Drawer
        open={isDrawerVisible}
        onOpenChange={open => {
          if (!open) handleDrawerClose();
        }}
        header={{
          title: 'Team Composition',
          description: `All members with access to ${selectedUserGroup.current?.name}`,
          onClose: handleDrawerClose,
        }}
      >
        <TeamDetailsDrawer groupId={selectedUserGroup.current?.id as string} />
      </Drawer>
    </>
  );
};

export default WalletAccessPermission;
