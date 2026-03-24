import { Button, carterColors, CarterRadioGroup, CarterSelect, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import Field from '@/components/field/field.component';
import { UserFormInput } from '@/modules/users/helper/user-form.helper';
import { USER_ROLE, USER_TYPE } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import {
  advertiser_permissions,
  publisher_permissions,
} from '@/components/roles-permissions-component/roles-permissions.component';
import ROUTES from '@/common/routes';
import { PlusIcon } from '@/lib/icons';
import { BrandSelection } from '@/components/brand-selection';
import TimezoneService from '@/services/timezone/timezone.service';
import styles from './user-account-form.module.scss';

const UserAccountForm = () => {
  const { query, push } = useRouter();
  const { isAdvertiser, permission: currentPermissions } = useUser();
  const { user: loggedInUser } = useUser();
  const { values, errors, setValues, setFieldValue, validateField } = useFormikContext<UserFormInput>();
  const timezoneService = useMemo(() => new TimezoneService(), []);
  const [timezoneList, setTimezoneList] = useState<Array<{ label: string; value: string }>>([]);

  const isSameUser = query?.id === loggedInUser?.id;
  const hasEditPermission = currentPermissions?.USER_MANAGEMENT.fullAccess && !isSameUser;
  const hasFullAccess = currentPermissions?.USER_MANAGEMENT.fullAccess;

  const userTypeOptions = useMemo(() => {
    const baseOptions = [{ label: 'Advertiser', value: USER_TYPE.ADVERTISER, testId: 'user-type-selector' }];
    if (!isAdvertiser) {
      baseOptions.push({
        label: 'Publisher',
        value: USER_TYPE.PUBLISHER,
        testId: 'user-type-selector',
      });
    }
    return baseOptions;
  }, [isAdvertiser]);

  const handleUserTypeChange = (value: string) => {
    if (value === USER_TYPE.ADVERTISER) {
      setValues(prev => ({
        ...prev,
        userType: USER_TYPE.ADVERTISER,
        roleType: USER_ROLE.SUPER_USER,
        permissions: advertiser_permissions,
        allowAllAdvertisers: false,
        selectedBrands: [],
      }));
      validateField('selectedBrands');
    } else {
      setValues(prev => ({
        ...prev,
        userType: USER_TYPE.PUBLISHER,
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

  return (
    <div className={styles.container}>
      <Typography variant="subtitle-medium" color={carterColors['text-900']}>
        Configure User
      </Typography>
      <Field label="Timezone" required errorMessage={errors.timeZoneName}>
        <CarterSelect
          options={timezoneList}
          disabled={!hasFullAccess}
          placeholder="Select Timezone"
          value={values.timeZoneName}
          id="timeZoneName"
          width="100%"
          readOnly
          isLoading={isLoadingTimezones}
          onChange={({ target }) => setFieldValue('timeZoneName', target.value)}
        />
      </Field>
      {!isSameUser && (
        <>
          <Field label="User Type" required>
            <CarterRadioGroup
              value={values.userType}
              onValueChange={handleUserTypeChange}
              options={userTypeOptions}
              radioFirst
              disabled={!hasEditPermission}
            />
          </Field>
          {values.userType === USER_TYPE.PUBLISHER && (
            <Field label="Brand Access" required>
              <CarterRadioGroup
                value={values.allowAllAdvertisers ? 'true' : 'false'}
                onValueChange={newValue =>
                  setValues(prev => ({
                    ...prev,
                    allowAllAdvertisers: newValue === 'true',
                    selectedBrands: [],
                  }))
                }
                options={[
                  { label: 'Allow all brands', value: 'true' },
                  {
                    label: 'Allow Specific Brands',
                    value: 'false',
                  },
                ]}
                radioFirst
                disabled={!hasEditPermission}
              />
            </Field>
          )}
          {(!values.allowAllAdvertisers || values.userType === USER_TYPE.ADVERTISER) && (
            <Field
              label="Select Brand"
              required
              errorMessage={errors.selectedBrands}
              RightComponent={() =>
                hasEditPermission && !isAdvertiser ? (
                  <Button
                    data-testid="add-new-advertiser"
                    onClick={() => push(ROUTES.ADVERTISERS.ADD_ADVERTISER)}
                    variant="text-only"
                    size="small"
                    iconPosition="left"
                    icon={<PlusIcon />}
                    label="Add New"
                    type="button"
                  />
                ) : null
              }
            >
              <BrandSelection
                selectedItems={values.selectedBrands || []}
                onSelectionChange={items => setFieldValue('selectedBrands', items)}
                disabled={!hasEditPermission}
                testId="user-brand-selection"
                disableParentAdvertiserSelection={!!query.id || isAdvertiser}
              />
            </Field>
          )}
        </>
      )}
    </div>
  );
};

export default UserAccountForm;
