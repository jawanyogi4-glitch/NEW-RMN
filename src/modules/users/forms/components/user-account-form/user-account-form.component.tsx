import { RadioGroup, SectionCard, Select } from 'carter-dsl';
import { useFormikContext } from 'formik';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { UserType } from 'types';
import { USER_ROLE } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import { UserPlusIcon } from '@/lib/icons';
import TimezoneService from '@/services/timezone/timezone.service';
import { getTouchedFieldError } from '@/common/form-helper';
import { advertiser_permissions, publisher_permissions } from '../../helper/user-roles-permissions.helper';
import { UserFormInput } from '../../helper/user-form.helper';
import styles from './user-account-form.module.scss';
import UserBrandSelection from './user-brand-selection/user-brand-selection.component';

const UserAccountForm = () => {
  const { query } = useRouter();
  const { isAdvertiser, permission: currentPermissions, user: loggedInUser } = useUser();
  const { values, errors, touched, setValues, setFieldValue, validateField } = useFormikContext<UserFormInput>();
  const timezoneService = useMemo(() => new TimezoneService(), []);
  const [timezoneList, setTimezoneList] = useState<Array<{ label: string; value: string }>>([]);

  const isSameUser = query?.id === loggedInUser?.id;
  const hasEditPermission = currentPermissions?.USER_MANAGEMENT.fullAccess && !isSameUser;
  const hasFullAccess = currentPermissions?.USER_MANAGEMENT.fullAccess;

  const timezoneError = getTouchedFieldError(touched, errors, 'timeZoneName');

  const userTypeOptions = useMemo(() => {
    const baseOptions = [{ label: 'Advertiser', value: UserType.Advertiser }];
    if (!isAdvertiser) {
      baseOptions.push({ label: 'Publisher', value: UserType.Publisher });
    }
    return baseOptions;
  }, [isAdvertiser]);

  const handleUserTypeChange = (value: string) => {
    if (value === UserType.Advertiser) {
      setValues(prev => ({
        ...prev,
        userType: UserType.Advertiser,
        roleType: USER_ROLE.SUPER_USER,
        permissions: advertiser_permissions,
        allowAllAdvertisers: false,
        selectedBrands: [],
      }));
      validateField('selectedBrands');
    } else {
      setValues(prev => ({
        ...prev,
        userType: UserType.Publisher,
        roleType: USER_ROLE.BASIC_USER,
        permissions: publisher_permissions,
        selectedBrands: [],
      }));
    }
  };

  const { isLoading: isLoadingTimezones } = useSWR(
    {
      key: 'timezones-for-user-form',
    },
    () => timezoneService.getTimezones({ page: 1, pageSize: 250 }),
    {
      onSuccess: response => {
        setTimezoneList(
          response?.timezones.content?.map(item => ({
            label: item?.timeZoneName as string,
            value: item?.timeZoneName as string,
          })) ?? [],
        );
      },
    },
  );

  const knownTimezoneOptions = useMemo(() => {
    if (!values.timeZoneName) return [];
    return [{ label: values.timeZoneName, value: values.timeZoneName }];
  }, [values.timeZoneName]);

  const showBrandSelection = !values.allowAllAdvertisers || values.userType === UserType.Advertiser;

  return (
    <SectionCard icon={<UserPlusIcon size={24} />} label="Configure User">
      <div className={styles.section_fields}>
        <div className={styles.full_width}>
          <Select
            type="single"
            label={{ label: 'Timezone', required: true }}
            placeholder="Select Timezone"
            value={values.timeZoneName}
            readOnly
            knownOptions={knownTimezoneOptions}
            disabled={!hasFullAccess}
            onValueChange={value => setFieldValue('timeZoneName', value)}
            validationState={timezoneError ? 'error' : 'none'}
            helperText={timezoneError}
            data-testid="user-timezone-select"
            list={
              {
                options: timezoneList,
                totalCount: timezoneList.length,
                loading: isLoadingTimezones,
                search: { enabled: true, placeholder: 'Search timezone' },
              } as never
            }
          />
        </div>

        {!isSameUser && (
          <>
            <RadioGroup
              name="userType"
              label={{ label: 'User Type', required: true }}
              orientation="horizontal"
              variant="container"
              value={values.userType}
              options={userTypeOptions}
              disabled={!hasEditPermission}
              onValueChange={handleUserTypeChange}
              data-testid="user-type-selector"
            />

            {values.userType === UserType.Publisher ? (
              <RadioGroup
                name="allowAllAdvertisers"
                label={{ label: 'Brand Access', required: true }}
                orientation="horizontal"
                variant="container"
                value={values.allowAllAdvertisers ? 'true' : 'false'}
                options={[
                  { label: 'Allow all brands', value: 'true' },
                  { label: 'Allow Specific Brands', value: 'false' },
                ]}
                disabled={!hasEditPermission}
                onValueChange={newValue =>
                  setValues(prev => ({
                    ...prev,
                    allowAllAdvertisers: newValue === 'true',
                    selectedBrands: [],
                  }))
                }
              />
            ) : (
              <div />
            )}

            <div
              className={`${styles.brand_selection_collapse} ${
                showBrandSelection ? styles.brand_selection_expanded : ''
              } ${styles.full_width}`}
              aria-hidden={!showBrandSelection}
            >
              <div className={styles.brand_selection_inner}>
                <UserBrandSelection
                  disabled={!hasEditPermission}
                  testId="user-brand-selection"
                  disableParentAdvertiserSelection={!!query.id || isAdvertiser}
                  canAddNewBrand={hasEditPermission && !isAdvertiser}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </SectionCard>
  );
};

export default UserAccountForm;
