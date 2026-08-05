import { useFormik } from 'formik';
import { useEffect, useMemo } from 'react';
import { AccountInput, Currency, Timezone } from 'types';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useAccount from '@/contexts/account/account-data.hook';
import AccountService from '@/services/account/account.service';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { showAlert } from '@/redux/actions';
import { globalSettingValidationSchema } from '@/common/schemas/account-settings.yup';
import useUser from '@/contexts/user-data/user-data.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import {
  AD_ITEM_AUTO_APPROVAL_KEYS,
  AD_ITEM_AUTO_APPROVAL_KEYS_LENGTH,
  AdItemBudgetKeys,
  CREATIVE_AUTO_APPROVAL_KEYS,
  CREATIVE_AUTO_APPROVAL_KEYS_LENGTH,
} from '../helper/global-settings.helper';
import type { ApproveFields } from '../components/switch-accordion/switch-accordion.component';

export type GlobalSettingFormInput = Omit<AccountInput, 'timezoneName' | 'logoUrl' | 'name'> & {
  timezoneName?: Timezone;
};

const getClearedAutoApproveFields = (
  autoApproveFields?: GlobalSettingFormInput['autoApproveFields'],
) => ({
  adItem: [
    ...AD_ITEM_AUTO_APPROVAL_KEYS.CONFIGURATION,
    ...AD_ITEM_AUTO_APPROVAL_KEYS.BUDGET,
    ...AD_ITEM_AUTO_APPROVAL_KEYS.AUDIENCE,
  ].reduce((acc, curr) => ({ ...acc, [curr.key]: false }), {}),
  creative: CREATIVE_AUTO_APPROVAL_KEYS.reduce((acc, curr) => ({ ...acc, [curr.key]: false }), {}),
  sharedFields: {
    ...(autoApproveFields?.sharedFields ?? {}),
    bidMultiplier: false,
  },
});

export const useGlobalSettingsForm = () => {
  const { permission, refetchUser } = useUser();
  const isViewOnly = permission?.ACCOUNT_SETUP?.viewAccess;
  const { enableBidMultiplier } = useFeatureFlag();
  const accountService = useMemo(() => new AccountService(), []);
  const { account } = useAccount();
  const { isDailyUpperLimitEnabled } = useConfigs();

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

  const AdItemAutoApprovalKeysLength = isDailyUpperLimitEnabled
    ? AD_ITEM_AUTO_APPROVAL_KEYS_LENGTH
    : AD_ITEM_AUTO_APPROVAL_KEYS_LENGTH - 2;

  const budgetKeys = useMemo(() => AdItemBudgetKeys(isDailyUpperLimitEnabled as boolean), [isDailyUpperLimitEnabled]);

  const isAllAdItemSelected = useMemo(() => {
    const activeAutoApproveAdItems = Object.values(values.autoApproveFields?.adItem ?? {}).filter(Boolean).length;
    return AdItemAutoApprovalKeysLength === activeAutoApproveAdItems;
  }, [values.autoApproveFields, AdItemAutoApprovalKeysLength]);

  const isAllCreativeSelected = useMemo(() => {
    const activeAutoApproveCreatives = Object.values(values.autoApproveFields?.creative ?? {}).filter(Boolean).length;
    return CREATIVE_AUTO_APPROVAL_KEYS_LENGTH === activeAutoApproveCreatives;
  }, [values.autoApproveFields]);

  // Keep Change Request in sync with selected fields / bid multiplier (same as legacy behavior).
  useEffect(() => {
    const isAnySelected =
      Object.values(values.autoApproveFields?.adItem ?? {}).some(Boolean) ||
      Object.values(values.autoApproveFields?.creative ?? {}).some(Boolean) ||
      !!values.autoApproveFields?.sharedFields?.bidMultiplier;

    if (isAnySelected !== values.approveChangeRequest) {
      setFieldValue('approveChangeRequest', isAnySelected);
    }
  }, [values.autoApproveFields]);

  const handleAutoApproveFieldChange = (key: string, checked: boolean, type: ApproveFields) => {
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

  const handleAllowAllClick = (type: ApproveFields) => {
    const prevValues = values.autoApproveFields;
    const items =
      type === 'adItem'
        ? [...AD_ITEM_AUTO_APPROVAL_KEYS.CONFIGURATION, ...budgetKeys, ...AD_ITEM_AUTO_APPROVAL_KEYS.AUDIENCE]
        : CREATIVE_AUTO_APPROVAL_KEYS;

    const isAllSelected = type === 'adItem' ? isAllAdItemSelected : isAllCreativeSelected;
    const updatedAutoApproveFields = items.reduce((acc, item) => ({ ...acc, [item.key]: !isAllSelected }), {});

    setFieldValue('autoApproveFields', {
      ...prevValues,
      [type]: updatedAutoApproveFields,
    });
  };

  const handleChangeRequestToggle = (isNextChecked: boolean) => {
    setValues(prev => ({
      ...prev,
      approveChangeRequest: isNextChecked,
      ...(!isNextChecked && {
        autoApproveFields: getClearedAutoApproveFields(prev.autoApproveFields),
      }),
    }));
  };

  return {
    account,
    isViewOnly,
    enableBidMultiplier,
    values,
    setFieldValue,
    handleSubmit,
    resetForm,
    dirty,
    isValid,
    budgetKeys,
    isAllAdItemSelected,
    isAllCreativeSelected,
    handleAutoApproveFieldChange,
    handleAllowAllClick,
    handleChangeRequestToggle,
  };
};
