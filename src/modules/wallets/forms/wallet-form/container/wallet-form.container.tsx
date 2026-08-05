import { FormikProvider, useFormik } from 'formik';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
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
import { Button, PageHeader } from 'carter-dsl';
import { useRouter } from 'next/router';
import ROUTES from '@/common/routes';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import { addWalletSchema } from '@/common/schemas/wallet-schema.yup';
import { showAlert } from '@/redux/actions';
import WalletService from '@/services/wallet/wallet.service';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import UsersService from '@/services/users/users.service';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser from '@/lib/date-time-parser';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import logger from '@/common/logger';
import {
  getWalletBreadcrumbHref,
  getWalletListRoute,
  OFFSITE_STRIPE_SETUP_KEY,
  PENDING_OFFSITE_WALLET_CREATE_KEY,
  clearOffsiteWalletSession,
  WalletEnums,
  WalletTabs,
} from '@/modules/wallets/common/wallet.common';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { buildWalletChannelConfig, INITIAL_WALLET_VALUES, WalletFormInput } from '../helper/wallet-form.helper';
import WalletDetails from '../components/wallet-details-form/wallet-details-form.component';
import WalletAccessPermission from '../components/wallet-access-permission/wallet-access-permission.component';
import styles from './wallet-form.module.scss';

const ONSITE_WALLET_DESCRIPTION = 'Manage wallet funds for on-site campaigns';
const UNIFIED_WALLET_DESCRIPTION = 'Wallet Funds unified campaigns across channels';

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
  const [isSubmitting, setIsSubmitting] = useState(false);

  const walletService = useMemo(() => new WalletService(), []);
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const userService = useMemo(() => new UsersService(), []);

  const initialWalletKind = useMemo(() => {
    if (walletKindParam === WalletKind.Offsite && canCreateOffsiteWallet) {
      return WalletKind.Offsite;
    }
    if (walletKindParam === WalletKind.Onsite && platformScope.onsite) {
      return WalletKind.Onsite;
    }
    if (!canCreateOffsiteWallet || !platformScope.offsite) {
      return WalletKind.Onsite;
    }
    if (!platformScope.onsite) {
      return WalletKind.Offsite;
    }
    return WalletKind.Onsite;
  }, [walletKindParam, platformScope, canCreateOffsiteWallet]);

  const [initialValues, setInitialValues] = useState<WalletFormInput>({
    ...INITIAL_WALLET_VALUES,
    kind: initialWalletKind,
    ...(initialWalletKind === WalletKind.Offsite && {
      channel: WalletChannel.OffSite,
      type: WalletType.Open,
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

    const isUnifiedCreate = kind === WalletKind.Offsite && !isEditForm;
    const isUnifiedCreditCardCreate =
      isUnifiedCreate && isAddFundToWallet && paymentMethod === WalletPaymentMethod.CreditCard;

    setIsSubmitting(true);
    try {
      const walletInputPayload: WalletInput = {
        name,
        status,
        currency,
        type,
        kind,
        channel: kind === WalletKind.Offsite ? WalletChannel.OffSite : WalletChannel.OnSite,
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
        ...(kind === WalletKind.Offsite
          ? {
              allowAllUserGroups: true,
              userGroupIdList: null,
            }
          : {
              allowAllUserGroups,
              userGroupIdList: allowAllUserGroups ? null : userGroupIdList?.map(item => Number((item as any)?.id)),
            }),
      };
      if (isEditForm) {
        await walletService.updateWallet(walletId, walletInputPayload);
        showAlert({ title: WalletEnums.WALLET_UPDATE, variant: 'success' });
        router.replace(getWalletListRoute(kind as WalletKind, platformScope));
      } else if (isUnifiedCreditCardCreate) {
        const setupResponse = await walletService.createOffsitePaymentSetup();
        const setup = setupResponse?.createOffsitePaymentSetup;

        if (!setup?.clientSecret || !setup?.intentId) {
          showAlert({
            title: 'Failed to initialize card setup. Please try again.',
            variant: 'danger',
          });
          return;
        }

        try {
          clearOffsiteWalletSession();
          sessionStorage.setItem(
            PENDING_OFFSITE_WALLET_CREATE_KEY,
            JSON.stringify({
              wallet: {
                ...walletInputPayload,
                paymentMethod: WalletPaymentMethod.CreditCard,
                initialFundingAmount: Number(amount),
              },
            }),
          );
          sessionStorage.setItem(
            OFFSITE_STRIPE_SETUP_KEY,
            JSON.stringify({
              clientSecret: setup.clientSecret,
              intentId: setup.intentId,
              amount: String(Number(amount)),
            }),
          );
        } catch {
          showAlert({
            title: 'Unable to start card setup. Please try again.',
            variant: 'danger',
          });
          return;
        }

        router.push(ROUTES.WALLET.OFFSITE_SETUP);
      } else {
        const response = await walletService.createWallet(walletInputPayload);
        const createdWalletId = response?.data?.createWallet?.id;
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
              id: createdWalletId,
              walletBalanceInput,
            });
            showAlert({ title: 'Successfully updated', variant: 'success' });
            router.replace(getWalletListRoute(kind as WalletKind, platformScope));
          }
        } else if (paymentMethod === WalletPaymentMethod.CreditCard) {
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
          addHidden('walletId', createdWalletId);
          addHidden('amount', String(Number(amount)));
          addHidden('gatewayType', paymentGatewayType);
          document.body.appendChild(form);
          form.submit();
        }
      }
    } catch (error) {
      logger.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formik = useFormik<WalletFormInput>({
    initialValues,
    enableReinitialize: true,
    validateOnMount: true,
    validationSchema: addWalletSchema,
    onSubmit: handleFormSubmit,
  });

  const { values, isValid, dirty, setTouched } = formik;

  const { data: prevWalletData, isLoading: isWalletDetailsLoading } = useSWR(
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
                      id: String(item.id),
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

  const prevWallet = prevWalletData?.walletById as Wallet;
  const isLoadingWalletDetails = isEditForm && isWalletDetailsLoading;
  const walletKind = (prevWallet?.kind ?? values.kind) as WalletKind;
  const isUnifiedWallet = walletKind === WalletKind.Offsite;
  const walletTypeLabel = isUnifiedWallet ? WalletTabs.OFFSITE_WALLET : WalletTabs.ONSITE_WALLET;
  const editTitle = prevWallet ? `Edit ${walletTypeLabel}` : 'Edit Wallet';

  const walletHref = getWalletBreadcrumbHref({
    isEditForm,
    walletId,
    walletKind,
    platformScope,
  });

  const title = isEditForm ? editTitle : walletTypeLabel;

  const description = isEditForm
    ? undefined
    : isUnifiedWallet
    ? UNIFIED_WALLET_DESCRIPTION
    : ONSITE_WALLET_DESCRIPTION;

  const handleDiscard = () => {
    if (isEditForm) {
      router.replace(`${ROUTES.WALLET.BASE}/${walletId}`);
      return;
    }
    router.push(getWalletListRoute(values.kind as WalletKind, platformScope));
  };

  return (
    <FormikProvider value={formik}>
      <form
        className={styles.container}
        onSubmit={async event => {
          event.preventDefault();
          const validationErrors = await formik.validateForm();
          if (Object.keys(validationErrors).length > 0) {
            setTouched(
              Object.keys(validationErrors).reduce(
                (acc, key) => ({ ...acc, [key]: true }),
                {} as Record<string, boolean>,
              ),
            );
            showAlert({
              title: 'Please fix the highlighted fields before saving.',
              variant: 'danger',
            });
            return;
          }
          await handleFormSubmit(formik.values);
        }}
      >
        <PageHeader
          loading={isLoadingWalletDetails}
          title={title}
          description={description}
          onBack={handleDiscard}
          breadcrumbs={[
            { label: 'Wallet', href: walletHref },
            { label: isEditForm ? editTitle : 'Create New Wallet' },
          ]}
          actions={
            <>
              <Button type="button" variant="secondary" size="medium" onClick={handleDiscard}>
                Discard
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="medium"
                loading={isSubmitting}
                disabled={!isValid || !dirty || isSubmitting || isLoadingWalletDetails}
                data-testid="submit-button"
              >
                {isEditForm ? 'Save Changes' : 'Save Wallet'}
              </Button>
            </>
          }
        />
        <WalletDetails isEditForm={isEditForm} wallet={prevWallet} />
        <WalletAccessPermission wallet={prevWallet} />
      </form>
    </FormikProvider>
  );
};

WalletForm.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default WalletForm;
