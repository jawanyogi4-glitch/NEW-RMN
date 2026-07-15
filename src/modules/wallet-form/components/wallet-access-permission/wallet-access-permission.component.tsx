import { useEffect, useRef, useState } from 'react';
import { CarterRadioGroup, TabularAutocomplete } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useRouter } from 'next/router';
import { Wallet, WalletType } from 'types';
import Field from '@/components/field/field.component';
import { Drawer } from '@/lib/material-ui';
import { BookUser } from '@/lib/icons';
import useUser from '@/contexts/user-data/user-data.hook';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { WalletEnums } from '@/modules/wallet/common/wallet.common';
import TeamComposition from '@/modules/wallet/components/team-composition';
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

const WalletAccessPermission = ({ wallet }: WalletAccessPermissionProps) => {
  const router = useRouter();
  const isEditForm = !!router.query.id;
  const { isAdvertiser, user, isLoading: isLoadingUser, isPublisher } = useUser();
  const { setFieldValue, setValues, touched, errors, values } = useFormikContext<WalletFormInput>();

  const selectedUserGroupId = useRef<string>();
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);

  const handleSeeAllClick = (index: string) => {
    selectedUserGroupId.current = index;
    setIsDrawerVisible(true);
  };

  const handleDrawerClose = () => {
    setIsDrawerVisible(false);
  };

  const {
    columns: advertiserColumns,
    isLoading: isLoadingAdvertisers,
    list: advertiserList,
    hasNextPage: hasNextAdvertiserPage,
    handleSearch: handleAdvertiserSearch,
    handleScroll: handleAdvertiserScroll,
    handleFilters: handleAdvertiserFilter,
  } = useAdvertiserListForDropdown({
    invokeAPI: values.type !== WalletType.Open,
    initialFilters: getAdvertiserInitialFiltersForWalletForm(user),
  });

  const {
    columns: parentCompanyColumns,
    isLoading: isLoadingParentCompany,
    list: parentCompanyList,
    hasNextPage: hasParentCompanyNextPage,
    handleScroll: handleParentListScroll,
    handleSearch: handleParentListSearch,
  } = useParentCompanyListForDropDown({
    invokeAPI: !isLoadingUser && values.type === WalletType.ParentLevel && !isAdvertiser,
  });

  const {
    columns: teamColumns,
    isLoading: isTeamLoading,
    groupList,
    hasNextPage: hasNextTeamPage,
    handleScroll: handleScrollForUserGroup,
    handleSearch: handleSearchForUserGroup,
  } = useGroupListForDropDown({
    invokeAPI: !values.allowAllUserGroups,
    handleSeeAllClick,
  });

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
  }, [values.parentCompanyId?.[0]?.id, values.type]);

  const isAdvertiserActionableForParentLevel = (item: any) => {
    return wallet?.parentLevelAdvertisersMapping
      ? !wallet.parentLevelAdvertisersMapping.some(parentAdvertiserItem => parentAdvertiserItem.id === Number(item?.id))
      : true;
  };

  return (
    <>
      <FormCardLayout
        headerProps={{
          title: 'Access and Permission',
          icon: <BookUser />,
        }}
      >
        <div className={styles.form_section}>
          <div className={styles.form_wrapper}>
            <div className={styles.wallet_type_wrapper}>
              {isPublisher && (
                <Field
                  label="Wallet Type"
                  required
                  moreInfo={WalletEnums.WALLET_TYPE_TOOLTIP}
                  errorMessage={touched.type && errors.type}
                >
                  <CarterRadioGroup
                    value={values.type}
                    disabled={isEditForm}
                    options={WALLET_TYPE_OPTIONS}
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
                        type: value,
                        parentLevelAdvertiserIds: [],
                        advertiserId: [],
                        parentCompanyId: [],
                      }));
                    }}
                    radioFirst
                  />
                </Field>
              )}

              {values.type === WalletType.ParentLevel && (
                <>
                  <Field
                    label="Parent Advertiser"
                    required
                    errorMessage={touched.parentCompanyId && errors.parentCompanyId}
                  >
                    <TabularAutocomplete
                      inputProps={{
                        placeholder: 'Search for Parent Advertiser',
                        disabled: isEditForm,
                      }}
                      enableRowSelection
                      showHeader={false}
                      options={parentCompanyList}
                      columns={parentCompanyColumns}
                      mode="single"
                      loading={isLoadingParentCompany}
                      selectedOptions={values.parentCompanyId ?? []}
                      hasNextPage={hasParentCompanyNextPage}
                      handleSearch={handleParentListSearch}
                      onScroll={handleParentListScroll}
                      onSelectionChange={val => {
                        setValues(prev => ({
                          ...prev,
                          parentCompanyId: val,
                          parentLevelAdvertiserIds: [],
                        }));
                        handleAdvertiserFilter(prev => ({
                          ...prev,
                          page: 1,
                          filters: {
                            ...prev.filters,
                            parentCompanyIds: val?.[0]?.id ? [val[0].id] : undefined,
                          },
                        }));
                      }}
                    />
                  </Field>
                  <Field
                    label="Advertisers"
                    moreInfo={WalletEnums.ADVERTISER_INFO}
                    errorMessage={touched.parentLevelAdvertiserIds && errors.parentLevelAdvertiserIds}
                  >
                    <TabularAutocomplete
                      inputProps={{
                        placeholder: 'Search Advertisers',
                        disabled: !values.parentCompanyId?.length,
                      }}
                      options={advertiserList}
                      columns={advertiserColumns}
                      showHeader={false}
                      enableRowSelection={row => isAdvertiserActionableForParentLevel(row.original)}
                      isChipActionable={isAdvertiserActionableForParentLevel}
                      loading={isLoadingAdvertisers}
                      selectedOptions={values.parentLevelAdvertiserIds ?? []}
                      hasNextPage={hasNextAdvertiserPage}
                      handleSearch={handleAdvertiserSearch}
                      onScroll={handleAdvertiserScroll}
                      onSelectionChange={val => {
                        setFieldValue('parentLevelAdvertiserIds', val);
                      }}
                    />
                  </Field>
                </>
              )}

              {values.type === WalletType.AdvertiserSpecific && (
                <Field label="Advertiser" required errorMessage={touched.advertiserId && errors.advertiserId}>
                  <TabularAutocomplete
                    inputProps={{
                      placeholder: 'Search Advertiser',
                      disabled: isEditForm,
                    }}
                    enableRowSelection
                    mode="single"
                    showHeader={false}
                    options={advertiserList}
                    columns={advertiserColumns}
                    loading={isLoadingAdvertisers}
                    selectedOptions={values.advertiserId ?? []}
                    hasNextPage={hasNextAdvertiserPage}
                    handleSearch={handleAdvertiserSearch}
                    onScroll={handleAdvertiserScroll}
                    onSelectionChange={val => {
                      setFieldValue('advertiserId', val);
                    }}
                  />
                </Field>
              )}
            </div>
            <div className={styles.access_wrapper}>
              <Field
                label="Limiting access"
                required
                moreInfo={WalletEnums.WALLET_LIMIT_TOOLTIP}
                errorMessage={touched.allowAllUserGroups && errors.allowAllUserGroups}
              >
                <CarterRadioGroup
                  value={values.allowAllUserGroups}
                  radioFirst
                  options={[
                    {
                      label: 'Allow access to all users',
                      value: true,
                    },
                    {
                      label: 'Limit access to individual teams',
                      value: false,
                    },
                  ]}
                  onValueChange={value => {
                    setValues(preValues => ({
                      ...preValues,
                      allowAllUserGroups: value,
                      userGroupIdList: [],
                    }));
                  }}
                />
              </Field>
              {!values.allowAllUserGroups && (
                <Field label="Teams" required errorMessage={touched.userGroupIdList && errors.userGroupIdList}>
                  <TabularAutocomplete
                    inputProps={{
                      placeholder: 'Search For Teams',
                    }}
                    enableRowSelection
                    options={groupList}
                    columns={teamColumns}
                    loading={isTeamLoading}
                    selectedOptions={values.userGroupIdList ?? []}
                    hasNextPage={hasNextTeamPage}
                    handleSearch={handleSearchForUserGroup}
                    onScroll={handleScrollForUserGroup}
                    onSelectionChange={val => setFieldValue('userGroupIdList', val)}
                  />
                </Field>
              )}
            </div>
          </div>
        </div>
      </FormCardLayout>
      <Drawer open={isDrawerVisible} onClose={handleDrawerClose} sx={{ zIndex: 1400 }} anchor="right">
        <TeamComposition userGroupId={selectedUserGroupId.current} onCloseClick={handleDrawerClose} />
      </Drawer>
    </>
  );
};

export default WalletAccessPermission;
