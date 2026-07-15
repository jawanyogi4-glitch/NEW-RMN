import { Button, CarterInput, CarterRadioGroup } from 'shyftlabs-dsl';
import {
  StatusType,
  UserGroup,
  Wallet,
  WalletActionType,
  WalletChannel,
  WalletInput,
  WalletKind,
  WalletPaymentMethod,
  WalletType,
} from 'types';
import { useRouter } from 'next/router';
import { FormikProvider, useFormik } from 'formik';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import ROUTES from '@/common/routes';
import PageHeader from '@/components/page-header/page-header.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import { addWalletSchema } from '@/common/schemas/wallet-schema.yup';
import { WalletIcon } from '@/lib/icons';
import Field from '@/components/field/field.component';
import { showAlert } from '@/redux/actions';
import WalletService from '@/services/wallet/wallet.service';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import UsersService from '@/services/users/users.service';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser from '@/lib/date-time-parser';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import logger from '@/common/logger';
import { getWalletListRoute, WalletEnums } from '@/modules/wallet/common/wallet.common';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import {
  buildWalletChannelConfig,
  INITIAL_WALLET_VALUES,
  WALLET_KIND_OPTIONS,
  WalletFormInput,
} from '../helper/wallet-form.helper';
import styles from '../styles/wallet-form.module.scss';
import WalletAddFunds from '../components/wallet-add-funds/wallet-add-funds.component';
import WalletAccessPermission from '../components/wallet-access-permission/wallet-access-permission.component';
import WalletSchedule from '../components/wallet-schedule/wallet-schedule.component';
import WalletOffsiteChannelAllocation from '../components/wallet-offsite-channel-allocation/wallet-offsite-channel-allocation.component';

const WalletForm: NextPageWithLayout = () => {
  const router = useRouter();
  const {
    paymentGateway: { paymentGatewayType },
  } = useConfigs();
  const { platformScope } = useAccountFeatures();
  const { enableOffsiteWallet } = useFeatureFlag();
  const { timeZone } = useAccount();
  const walletId = router.query.id as string;
  const isEditForm = !!router.query.id;
  const walletKindParam = router.query.kind as WalletKind;
  const canCreateOffsiteWallet = enableOffsiteWallet && platformScope.offsite;

  const walletService = useMemo(() => new WalletService(), []);
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const userService = useMemo(() => new UsersService(), []);

  const initialWalletKind = useMemo(() => {
    if (!canCreateOffsiteWallet) {
      return WalletKind.Onsite;
    }
    if (walletKindParam) {
      return walletKindParam;
    }
    return platformScope.onsite ? WalletKind.Onsite : WalletKind.Offsite;
  }, [walletKindParam, platformScope, canCreateOffsiteWallet]);

  const [initialValues, setInitialValues] = useState<WalletFormInput>({
    ...INITIAL_WALLET_VALUES,
    kind: initialWalletKind,
    ...(initialWalletKind === WalletKind.Offsite && {
      isAddFundToWallet: true,
    }),
  });

  const handleFormSubmit = async (formValues: WalletFormInput) => {
    const {
      isAddFundToWallet,
      isScheduled,
      startDate,
      endDate,
      name,
      advertiserId,
      status,
      currency,
      amount,
      allowAllUserGroups,
      userGroupIdList,
      paymentMethod,
      fileUrl,
      downloadUrl: _downloadUrl,
      ioContractNumber,
      type,
      parentCompanyId,
      parentLevelAdvertiserIds,
      kind,
      channelConfig,
    } = formValues;
    try {
      const walletInputPayload: WalletInput = {
        name,
        status,
        currency,
        type,
        kind,
        channelConfig: kind === WalletKind.Offsite ? buildWalletChannelConfig(channelConfig) : undefined,
        allowAllAdvertisers: type === WalletType.Open,
        ...(isScheduled &&
          isEditForm && {
            startDate: DateUtils.getStartDateInUTC(startDate, timeZone) as string,
            endDate: DateUtils.getEndDateInUTC(endDate, timeZone) as string,
          }),
        ...(type === WalletType.AdvertiserSpecific && {
          advertiserId: advertiserId?.[0]?.id,
        }),
        ...(type === WalletType.ParentLevel && {
          parentCompanyId: parentCompanyId?.[0]?.id,
          parentLevelAdvertiserIds: parentLevelAdvertiserIds?.length
            ? parentLevelAdvertiserIds?.map(aId => aId?.id)
            : null,
        }),
        allowAllUserGroups,
        userGroupIdList: allowAllUserGroups ? null : userGroupIdList?.map(item => Number((item as any)?.id)),
      };
      if (isEditForm) {
        await walletService.updateWallet(walletId, walletInputPayload);
        showAlert({ title: WalletEnums.WALLET_UPDATE, variant: 'success' });
        router.replace(getWalletListRoute(kind as WalletKind, platformScope));
      } else {
        const response = await walletService.createWallet(walletInputPayload);
        const walletId = response?.data?.createWallet?.id;
        showAlert({ title: WalletEnums.WALLET_CREATE, variant: 'success' });
        if (!isAddFundToWallet) {
          router.replace(getWalletListRoute(kind as WalletKind, platformScope));
        } else if (paymentMethod === WalletPaymentMethod.Contract) {
          if (response) {
            const walletBalanceInput = {
              paymentMethod,
              actionType: WalletActionType.FundsAddedWithLegalContract,
              amount: Number(amount),
              fileUrl,
              ioContractNumber,
            };
            await walletService.updateWalletBalance({
              id: walletId,
              walletBalanceInput,
            });
            showAlert({ title: 'Successfully updated', variant: 'success' });
            router.replace(getWalletListRoute(kind as WalletKind, platformScope));
          }
        } else {
          const form = document.createElement('form');
          form.method = 'POST';
          form.action = `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/api/stripe/create-payment-intent`;
          const addHidden = (name: string, value: string) => {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = name;
            input.value = value;
            form.appendChild(input);
          };
          addHidden('walletId', walletId);
          addHidden('amount', String(Number(amount)));
          addHidden('gatewayType', paymentGatewayType);
          document.body.appendChild(form);
          form.submit();
        }
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const formik = useFormik<WalletFormInput>({
    initialValues,
    enableReinitialize: true,
    validationSchema: addWalletSchema,
    onSubmit: handleFormSubmit,
  });

  const { setValues, handleChange, handleSubmit, touched, errors, values, dirty, isValid } = formik;

  const { data: prevWalletData } = useSWR(
    walletId
      ? {
          id: walletId,
        }
      : null,
    payload => walletService.getWalletById(payload.id),
    {
      onSuccess: async response => {
        if (response?.walletById) {
          const wallet = response.walletById;
          let previousData: WalletFormInput = {
            ...initialValues,
            name: wallet?.name,
            type: wallet.type,
            currency: wallet.currency,
            kind: wallet.kind,
            isAddFundToWallet: false,
            totalAmount: Number(wallet.totalAmount) || 0,
            channelConfig:
              wallet.channelConfig?.map(item => ({
                budget: item?.budget as string,
                enabled: Number(item?.budget) > 0,
                channel: item?.channel as string,
              })) || [],
            status: wallet.status || StatusType.Active,
            allowAllAdvertisers: !!wallet?.allowAllAdvertisers,
            allowAllUserGroups: !!wallet?.allowAllUserGroups,
            ...(wallet.startDate &&
              wallet.endDate && {
                isScheduled: true,
                startDate: wallet.startDate,
                endDate: !DateUtils.isEOD(wallet.endDate, timeZone)
                  ? DateTimeParser.utc(wallet?.endDate).add(1, 'second')
                  : wallet?.endDate,
              }),
          };

          if (wallet.type === WalletType.AdvertiserSpecific && wallet.advertiserId) {
            previousData = {
              ...previousData,
              advertiserId: [
                {
                  name: wallet.advertiserName as string,
                  id: wallet.advertiserId,
                },
              ],
            };
          }

          if (wallet.type === WalletType.ParentLevel && wallet.parentCompanyId) {
            const response = await parentCompanyService.getParentCompanyById(wallet.parentCompanyId);
            if (response.parentCompanyById) {
              previousData = {
                ...previousData,
                parentCompanyId: wallet.parentCompanyId
                  ? [{ name: response.parentCompanyById.name ?? '', id: wallet.parentCompanyId }]
                  : [],
                parentLevelAdvertiserIds: wallet.parentLevelAdvertisersMapping
                  ? wallet.parentLevelAdvertisersMapping.map(item => ({
                      name: item.name,
                      id: item.id,
                    }))
                  : null,
              };
            }
          }

          if (!wallet?.allowAllUserGroups && wallet?.userGroupIdList && wallet?.userGroupIdList?.length > 0) {
            const response = await userService.getAllTeamsTyped({
              page: 1,
              pageSize: wallet.userGroupIdList.length,
              filters: {
                walletId,
              },
            });
            const userGroupIdList = (response?.userGroups.content as Array<UserGroup>) ?? [];
            previousData = {
              ...previousData,
              userGroupIdList,
            };
          }
          setInitialValues(previousData);
        }
      },
    },
  );

  return (
    <FormikProvider value={formik}>
      <form className={styles.container} onSubmit={handleSubmit}>
        <PageHeader
          showBackButton
          variant="v2"
          sticky
          title={isEditForm ? 'Edit Wallet' : 'Create New Wallet'}
          ActionComponent={() => (
            <div className={styles.header_actions}>
              <Button
                label="Cancel"
                variant="text-only"
                type="button"
                onClick={() => {
                  isEditForm
                    ? router.push(`${ROUTES.WALLET.BASE}/${walletId}`)
                    : router.push(getWalletListRoute(values.kind as WalletKind, platformScope));
                }}
                size="small"
              />
              <Button
                data-testid="submit-button"
                label={
                  isEditForm
                    ? 'Save Changes'
                    : values.paymentMethod === WalletPaymentMethod.CreditCard
                    ? 'Create Wallet & Pay'
                    : 'Create Wallet'
                }
                disabled={!isValid || !dirty}
                type="submit"
                size="small"
              />
            </div>
          )}
        />
        <div className={styles.body_container}>
          <FormCardLayout
            headerProps={{
              title: 'Wallet Details',
              icon: <WalletIcon />,
            }}
          >
            <div className={styles.form_wrapper}>
              <Field label="Wallet Name" required fullWidth>
                <CarterInput
                  data-testid="walletName"
                  id="name"
                  type="text"
                  error={Boolean(touched.name && !!errors.name)}
                  placeholder="Enter a name for your Wallet"
                  name="name"
                  errorMessage={touched.name && !!errors.name ? errors.name : ''}
                  value={values.name}
                  onChange={handleChange}
                />
              </Field>

              {platformScope.both && canCreateOffsiteWallet && (
                <Field label="Wallet Channel" required errorMessage={touched.kind && errors.kind}>
                  <CarterRadioGroup
                    radioFirst
                    className={styles.wallet_kind_radio_group}
                    options={WALLET_KIND_OPTIONS.map(option => ({
                      ...option,
                      mainClass: values.kind === option.value ? styles.wallet_kind_active : styles.wallet_kind_inactive,
                    }))}
                    value={values.kind as WalletKind}
                    onValueChange={value =>
                      setValues(prev => ({
                        ...prev,
                        kind: value,
                        channel: value === WalletKind.Offsite ? WalletChannel.OffSite : WalletChannel.OnSite,
                        ...(value === WalletKind.Offsite && {
                          isAddFundToWallet: true,
                          channelConfig: [],
                          channel: WalletChannel.OffSite,
                        }),
                      }))
                    }
                    disabled={isEditForm}
                  />
                </Field>
              )}

              {!isEditForm && <WalletAddFunds />}
              {values.kind === WalletKind.Onsite && <WalletSchedule wallet={prevWalletData?.walletById as Wallet} />}
              {values.kind === WalletKind.Offsite && (
                <WalletOffsiteChannelAllocation wallet={prevWalletData?.walletById as Wallet} />
              )}
            </div>
          </FormCardLayout>
          <WalletAccessPermission wallet={prevWalletData?.walletById as Wallet} />
        </div>
      </form>
    </FormikProvider>
  );
};

WalletForm.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default WalletForm;
