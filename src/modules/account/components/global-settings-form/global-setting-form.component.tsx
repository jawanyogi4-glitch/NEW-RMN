import { useFormik } from 'formik';
import { useEffect, useMemo, useState } from 'react';
import { AccountInput, Currency, Timezone, TimezonesQueryVariables } from 'types';
import { CarterSwitch, CarterSelect, Typography, carterColors, Button } from 'shyftlabs-dsl';
import { unionBy } from 'lodash';
import useSWR from 'swr';
import { Divider } from '@mui/material';
import { CURRENCY_OPTIONS } from '@/common/picker-options';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import TimezoneService from '@/services/timezone/timezone.service';
import useAccount from '@/contexts/account/account-data.hook';
import AccountService from '@/services/account/account.service';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { showAlert } from '@/redux/actions';
import { globalSettingValidationSchema } from '@/common/schemas/account-settings.yup';
import useUser from '@/contexts/user-data/user-data.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { RotateCw } from '@/lib/icons';
import {
  AD_ITEM_AUTO_APPROVAL_KEYS,
  AD_ITEM_AUTO_APPROVAL_KEYS_LENGTH,
  AdItemBudgetKeys,
  CREATIVE_AUTO_APPROVAL_KEYS,
  CREATIVE_AUTO_APPROVAL_KEYS_LENGTH,
} from '../../helper/global-settings.helper';
import SwitchAccordion, { approveFields } from './switch-accordion/switch-accordion.component';
import styles from './global-settings.module.scss';

type GlobalSettingFormInput = Omit<AccountInput, 'timezoneName' | 'logoUrl' | 'name'> & {
  timezoneName?: Timezone;
};

const GlobalSettingForm: React.FC = () => {
  const { permission } = useUser();
  const isViewOnly = permission?.ACCOUNT_SETUP?.viewAccess;
  const timezoneService = useMemo(() => new TimezoneService(), []);
  const { enableBidMultiplier } = useFeatureFlag();
  const accountService = useMemo(() => new AccountService(), []);
  const { refetchUser } = useUser();
  const { account } = useAccount();

  const [timezoneList, setTimezoneList] = useState<Array<Record<'label' | 'value', string>>>(
    account?.timeZoneName ? [{ label: account?.timeZoneName, value: account?.timeZoneName }] : [],
  );
  const [loadTimezoneData, setLoadTimezoneData] = useState<boolean>(false);
  const [timezoneFilters, setTimezoneFilters] = useState<TimezonesQueryVariables>({
    page: 1,
    pageSize: 20,
  });

  const { values, setValues, setFieldValue, handleSubmit, resetForm, dirty, isValid } =
    useFormik<GlobalSettingFormInput>({
      initialValues: {
        currency: Currency.Usd || account?.currency,
        approveWalletRequest: account?.approveWalletRequest || false,
        approveChangeRequest: account?.approveChangeRequest || false,
        autoApproveFields: {
          adItem: account?.autoApproveFields?.adItem || {},
          creative: account?.autoApproveFields?.creative || {},
          sharedFields: account?.autoApproveFields?.sharedFields || {},
        },
        timeZoneName: account?.timeZoneName,
      },
      enableReinitialize: true,
      validationSchema: globalSettingValidationSchema,
      onSubmit: async () => {
        const payload = {
          id: account?.id ?? '',
          account: {
            ...values,
            name: account?.name ?? '',
            logoUrl: account?.logoUrl,
            timeZoneName: values.timeZoneName ?? account?.timeZoneName,
          },
        };
        const response = await accountService.updateAccountById(payload as any);
        if (response?.updateAccount?.id) {
          refetchUser();
          showAlert({ title: 'Account Settings Updated', variant: AlertVariant.SUCCESS });
        }
      },
    });

  const { isDailyUpperLimitEnabled } = useConfigs();

  const {
    data: timezoneFromQuery,
    isLoading: isLoadingTimezone,
    isValidating: isValidatingTimezone,
  } = useSWR(
    loadTimezoneData
      ? {
          key: 'timezones',
          timezoneFilters,
        }
      : null,
    payload => timezoneService.getTimezones(payload.timezoneFilters, { silent: true }),
    {
      onSuccess: response => {
        const localList =
          response?.timezones?.content?.map(item => ({
            label: item?.timeZoneName ?? '',
            value: item?.timeZoneName ?? '',
          })) ?? [];
        setTimezoneList(prev => unionBy(prev, localList, 'value'));
      },
    },
  );

  const handleTimezoneScroll = () => {
    const hasNextTimeZonePage = Number(timezoneFromQuery?.timezones?.totalCount) > Number(timezoneList.length);
    if (hasNextTimeZonePage) {
      setTimezoneFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  const loadTimezoneDetails = () => {
    if (!loadTimezoneData) {
      setLoadTimezoneData(true);
    }
  };

  const AdItemAutoApprovalKeysLength = isDailyUpperLimitEnabled
    ? AD_ITEM_AUTO_APPROVAL_KEYS_LENGTH
    : AD_ITEM_AUTO_APPROVAL_KEYS_LENGTH - 2;

  const isAllAdItemSelected = useMemo(() => {
    const activeAutoApproveAdItems = Object.values(values.autoApproveFields?.adItem).filter(Boolean).length;
    return AdItemAutoApprovalKeysLength === activeAutoApproveAdItems;
  }, [values.autoApproveFields]);

  const isAllCreativeSelected = useMemo(() => {
    const activeAutoApproveAdItems = Object.values(values.autoApproveFields?.creative).filter(Boolean).length;
    return CREATIVE_AUTO_APPROVAL_KEYS_LENGTH === activeAutoApproveAdItems;
  }, [values.autoApproveFields]);

  useEffect(() => {
    const isAnySelected =
      Object.values(values.autoApproveFields?.adItem).some(Boolean) ||
      Object.values(values.autoApproveFields?.creative).some(Boolean) ||
      values.autoApproveFields?.sharedFields?.bidMultiplier;
    if (isAnySelected !== values.approveChangeRequest) {
      setFieldValue('approveChangeRequest', isAnySelected);
    }
  }, [values.autoApproveFields]);

  const handleAutoApproveFieldChange = (key: string, checked: boolean, type: approveFields) => {
    const prevValues = values.autoApproveFields;
    if (type === 'adItem') {
      setFieldValue('autoApproveFields', {
        ...prevValues,
        adItem: {
          ...(prevValues.adItem ?? {}),
          [key]: checked,
        },
      });
      return;
    }
    setFieldValue('autoApproveFields', {
      ...prevValues,
      creative: {
        ...(prevValues.creative ?? {}),
        [key]: checked,
      },
    });
  };

  const handleAllowAllClick = (type: approveFields) => {
    const prevValues = values.autoApproveFields;
    const items =
      type === 'adItem'
        ? [
            ...AD_ITEM_AUTO_APPROVAL_KEYS.CONFIGURATION,
            ...AdItemBudgetKeys(isDailyUpperLimitEnabled as boolean),
            ...AD_ITEM_AUTO_APPROVAL_KEYS.AUDIENCE,
          ]
        : CREATIVE_AUTO_APPROVAL_KEYS;

    const isAllSelected = type === 'adItem' ? isAllAdItemSelected : isAllCreativeSelected;

    const updatedAutoApproveFields = items.reduce((acc, item) => ({ ...acc, [item.key]: !isAllSelected }), {});
    setFieldValue('autoApproveFields', {
      ...prevValues,
      [type]: updatedAutoApproveFields,
    });
  };

  const handleTimezoneChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newValue = e.target.value;
    setFieldValue('timeZoneName', newValue);
  };

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <div className={styles.sticky_header}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Global Settings
        </Typography>
        {!isViewOnly && (
          <div className={styles.sticky_header_actions}>
            <Button
              label="Reset"
              icon={<RotateCw />}
              iconPosition="left"
              variant="text-only"
              size="small"
              disabled={!dirty}
              onClick={() => resetForm()}
            />
            <Button label="Save Changes" variant="primary" size="small" type="submit" disabled={!dirty || !isValid} />
          </div>
        )}
      </div>
      <div className={styles.network_container}>
        <Typography variant="body-regular" color={carterColors['text-900']}>
          Network Settings
        </Typography>
        <div className={styles.form_row}>
          <CarterSelect
            id="timezone"
            label="Timezone"
            width="100%"
            disabled={isViewOnly}
            options={timezoneList}
            isLoading={isLoadingTimezone || isValidatingTimezone}
            fallbackLabel={account?.timeZoneName ?? ''}
            value={values.timeZoneName ?? ''}
            placeholder="Search for Timezone"
            hasMore={Number(timezoneFromQuery?.timezones?.totalCount) > Number(timezoneList.length)}
            onLoadMore={handleTimezoneScroll}
            onFocus={loadTimezoneDetails}
            onChange={handleTimezoneChange}
            readOnly
          />
          <CarterSelect
            name="currency"
            label="Currency"
            disabled={isViewOnly}
            width="100%"
            className={styles.select_container}
            options={CURRENCY_OPTIONS}
            value={values?.currency ?? ''}
            onChange={event => setFieldValue('currency', event.target.value)}
            readOnly
          />
        </div>
      </div>
      <div className={styles.request_settings_container}>
        <div>
          <Typography variant="body-regular" color={carterColors['text-900']}>
            Network Settings
          </Typography>
          <Typography variant="body-regular" color={carterColors['text-600']}>
            Customize your Permission as per requirements
          </Typography>
        </div>
        <div className={styles.section_header}>
          <Typography variant="body-regular" color={carterColors['text-900']}>
            Wallet
          </Typography>
          <CarterSwitch
            id="wallet-toggle"
            variant="DEFAULT"
            filled={false}
            checked={!!values.approveWalletRequest}
            onChange={event => setFieldValue('approveWalletRequest', event.target.checked)}
            disabled={isViewOnly}
          />
        </div>
        <Divider />
        <div className={styles.note_box}>
          <Typography variant="caption-regular" color={carterColors['text-600']}>
            Enable Change Request to allow specific fields within Ad Items and Creatives to be updated without requiring
            re-approval. Simply select the fields you want to permit for direct changes. All other unselected fields
            will continue to follow the approval workflow.
          </Typography>
        </div>
        <div className={styles.section_header}>
          <Typography variant="body-regular" color={carterColors['text-900']}>
            Change Request
          </Typography>
          <CarterSwitch
            variant="DEFAULT"
            id="change-request"
            filled={false}
            disabled={isViewOnly}
            checked={!!values.approveChangeRequest}
            onChange={event => {
              const isNextChecked = event.target.checked;
              setValues((prev: any) => ({
                ...prev,
                approveChangeRequest: isNextChecked,
                ...(!isNextChecked && {
                  autoApproveFields: {
                    adItem: [
                      ...AD_ITEM_AUTO_APPROVAL_KEYS.CONFIGURATION,
                      ...AD_ITEM_AUTO_APPROVAL_KEYS.BUDGET,
                      ...AD_ITEM_AUTO_APPROVAL_KEYS.AUDIENCE,
                    ].reduce(
                      (acc, curr) => ({
                        ...acc,
                        [curr.key]: false,
                      }),
                      {},
                    ),
                    creative: CREATIVE_AUTO_APPROVAL_KEYS.reduce(
                      (acc, curr) => ({
                        ...acc,
                        [curr.key]: false,
                      }),
                      {},
                    ),
                  },
                }),
              }));
            }}
          />
        </div>

        {enableBidMultiplier && (
          <div className={styles.section_header}>
            <Typography variant="body-regular" color={carterColors['text-900']}>
              Bid Multiplier
            </Typography>
            <CarterSwitch
              variant="DEFAULT"
              id="bid-multiplier"
              filled={false}
              disabled={isViewOnly}
              checked={values?.autoApproveFields?.sharedFields?.bidMultiplier ?? false}
              onChange={event => setFieldValue('autoApproveFields.sharedFields.bidMultiplier', event.target.checked)}
            />
          </div>
        )}

        <div className={styles.selection}>
          <div className={styles.selection_right}>
            <div className={styles.section_top}>
              <Typography variant="body-regular" color={carterColors['text-900']}>
                Ad Items
              </Typography>
              <CarterSwitch
                id="adItems-toggle"
                variant="DEFAULT"
                label={isAllAdItemSelected ? 'Deny All' : 'Allow All'}
                filled={false}
                checked={isAllAdItemSelected}
                onChange={() => handleAllowAllClick('adItem')}
                disabled={isViewOnly}
              />
            </div>
            <div className={styles.accordion_wrapper}>
              <SwitchAccordion
                title="Configuration "
                key="configuration-adItem"
                type="adItem"
                list={AD_ITEM_AUTO_APPROVAL_KEYS.CONFIGURATION}
                onChange={(key, checked) => handleAutoApproveFieldChange(key, checked, 'adItem')}
                values={values.autoApproveFields.adItem}
                disabled={isViewOnly}
              />
              <SwitchAccordion
                type="adItem"
                key="budget-adItem"
                values={values.autoApproveFields.adItem}
                title="Budget "
                list={AdItemBudgetKeys(isDailyUpperLimitEnabled as boolean)}
                onChange={(key, checked) => handleAutoApproveFieldChange(key, checked, 'adItem')}
                disabled={isViewOnly}
              />
              <SwitchAccordion
                type="adItem"
                title="Audience Targeting "
                key="audience-adItem"
                values={values.autoApproveFields.adItem}
                list={AD_ITEM_AUTO_APPROVAL_KEYS.AUDIENCE}
                onChange={(key, checked) => handleAutoApproveFieldChange(key, checked, 'adItem')}
                disabled={isViewOnly}
              />
            </div>
          </div>
          <div className={styles.selection_left}>
            <div className={styles.section_top}>
              <Typography variant="body-regular" color={carterColors['text-900']}>
                Creatives
              </Typography>
              <CarterSwitch
                id="creative-toggle"
                variant="DEFAULT"
                label={isAllCreativeSelected ? 'Deny All' : 'Allow All'}
                filled={false}
                checked={isAllCreativeSelected}
                onChange={() => handleAllowAllClick('creative')}
                disabled={isViewOnly}
              />
            </div>
            <div className={styles.accordion_wrapper}>
              <SwitchAccordion
                title="Creatives "
                type="creative"
                key="creative-adItem"
                values={values.autoApproveFields.creative}
                list={CREATIVE_AUTO_APPROVAL_KEYS}
                onChange={(key, checked) => handleAutoApproveFieldChange(key, checked, 'creative')}
                disabled={isViewOnly}
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};

export default GlobalSettingForm;
