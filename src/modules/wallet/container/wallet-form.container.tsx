import {
  Button,
  CarterCheckbox,
  CarterInput,
  CarterRadioGroup,
  CarterSelect,
  TabularAutocomplete,
  Typography,
} from 'shyftlabs-dsl';
import {
  StatusType,
  UserGroup,
  WalletActionType,
  WalletChannel,
  WalletInput,
  WalletPaymentMethod,
  WalletType,
} from 'types';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import { ChangeEvent, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import ROUTES from '@/common/routes';
import PageHeader from '@/components/page-header/page-header.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import { addWalletSchema } from '@/common/schemas/wallet-schema.yup';
import useUser from '@/contexts/user-data/user-data.hook';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { BookUser } from '@/lib/icons';
import Field from '@/components/field/field.component';
import { Drawer } from '@/lib/material-ui';
import { WALLET_CHANNELS, WALLET_PAYMENT_CREDIT_CARD_OPTION, WALLET_PAYMENT_OPTIONS } from '@/common/picker-options';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import FileUploadButton from '@/components/button/file-upload.component';
import { showAlert } from '@/redux/actions';
import WalletService from '@/services/wallet/wallet.service';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import UsersService from '@/services/users/users.service';
import useAccount from '@/contexts/account/account-data.hook';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import DateTimeParser from '@/lib/date-time-parser';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import logger from '@/common/logger';
import styles from '../styles/wallet-form.module.scss';
import { WalletEnums } from '../common/wallet.common';
import {
  getAdvertiserInitialFiltersForWalletForm,
  INITIAL_WALLET_VALUES,
  useAdvertiserListForDropdown,
  useFileHandlerForWallet,
  useGroupListForDropDown,
  useParentCompanyListForDropDown,
  WALLET_TYPE_OPTIONS,
  WalletFormInput,
} from '../helpers/wallet-form.helper';
import TeamComposition from '../components/team-composition';

const WalletForm: NextPageWithLayout = () => {
  const router = useRouter();
  const { isAdvertiser, user, isLoading: isLoadingUser, isPublisher } = useUser();
  const { account, timeZone } = useAccount();
  const { paymentGateway, pickerMinDate } = useConfigs();
  const { creditCardEnabled } = paymentGateway;
  const walletId = router.query.id as string;
  const isEditForm = !!router.query.id;

  const walletService = useMemo(() => new WalletService(), []);
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const userService = useMemo(() => new UsersService(), []);

  const selectedUserGroupId = useRef<string>();
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);

  const [initialValues, setInitialValues] = useState<WalletFormInput>({
    ...INITIAL_WALLET_VALUES,
    channel: isAdvertiser ? WalletChannel.OnSite : '',
  });

  const minimumStartDate = account?.createdAt
    ? DateTimeParser(account.createdAt)
    : pickerMinDate
    ? DateTimeParser(pickerMinDate)
    : undefined;

  const walletPaymentMethods = useMemo(() => {
    if (isAdvertiser) {
      return creditCardEnabled ? [WALLET_PAYMENT_CREDIT_CARD_OPTION] : [];
    }
    return creditCardEnabled
      ? WALLET_PAYMENT_OPTIONS.concat(WALLET_PAYMENT_CREDIT_CARD_OPTION)
      : WALLET_PAYMENT_OPTIONS;
  }, [isAdvertiser, creditCardEnabled]);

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
      channel,
      paymentMethod,
      fileUrl,
      downloadUrl: _downloadUrl,
      ioContractNumber,
      type,
      parentCompanyId,
      parentLevelAdvertiserIds,
    } = formValues;
    try {
      const walletInputPayload: WalletInput = {
        name,
        channel,
        status,
        currency,
        type,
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
        router.replace(ROUTES.WALLET.BASE);
      } else {
        const response = await walletService.createWallet(walletInputPayload);
        const walletId = response?.data?.createWallet?.id;
        showAlert({ title: WalletEnums.WALLET_CREATE, variant: 'success' });
        if (!isAddFundToWallet) {
          router.replace(ROUTES.WALLET.BASE);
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
            router.replace(ROUTES.WALLET.BASE);
          }
        } else {
          router.replace(`${ROUTES.WALLET.PAYMENT}?walletId=${walletId}&amount=${Number(amount)}`);
        }
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const { setFieldValue, handleChange, handleSubmit, setValues, touched, errors, values, dirty, isValid } =
    useFormik<WalletFormInput>({
      initialValues,
      enableReinitialize: true,
      validationSchema: addWalletSchema,
      onSubmit: handleFormSubmit,
    });

  const handleContractErrors = () => {
    let fileError = undefined;
    let ioNumberError = undefined;
    if (touched.fileUrl && !!errors.fileUrl) {
      fileError = errors.fileUrl;
    }
    if (touched.ioContractNumber ?? !!errors.ioContractNumber) {
      ioNumberError = errors.ioContractNumber;
    }

    return `${fileError ?? ''} ${ioNumberError ?? ''}`;
  };

  const handleSeeAllClick = (index: string) => {
    selectedUserGroupId.current = index;
    setIsDrawerVisible(true);
  };

  const handleDrawerClose = () => {
    setIsDrawerVisible(false);
  };

  const { handleFileSelect: handleIOContractSelect, handleFileRemove: handleIOContractRemove } =
    useFileHandlerForWallet();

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
            channel: wallet.channel,
            currency: wallet.currency,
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

            handleAdvertiserFilter(prev => ({
              ...prev,
              filters: {
                ...prev.filters,
                parentCompanyIds: wallet.parentCompanyId ? [wallet.parentCompanyId] : null,
              },
            }));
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

  const isDateRangeAllowed = prevWalletData?.walletById?.paymentMethod === WalletPaymentMethod.Contract;
  const isStartDateDisabled = isDateRangeAllowed && Number(prevWalletData.walletById?.totalAmount) > 0;
  const minEndDateTime = useMemo(() => {
    const now = DateTimeParser.tz(timeZone);
    const parsedStartDate =
      typeof values.startDate === 'string'
        ? DateTimeParser.tz(values.startDate, timeZone)
        : values.startDate?.clone?.() || now;
    return parsedStartDate.clone().add(1, 'hour');
  }, [values.startDate, timeZone]);

  const isAdvertiserActionableForParentLevel = (item: any) => {
    return prevWalletData?.walletById?.parentLevelAdvertisersMapping
      ? prevWalletData?.walletById?.parentLevelAdvertisersMapping?.findIndex(
          parentAdvertiserItem => parentAdvertiserItem.id === Number(item?.id),
        ) === -1
      : true;
  };

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const response = await handleIOContractSelect(event);
    if (response?.downloadUrl && response.fileUrl) {
      setValues(prev => ({
        ...prev,
        fileUrl: response.fileUrl,
        downloadUrl: response.downloadUrl,
      }));
    }
  };

  const handleFileRemove = async () => {
    const isDeleted = await handleIOContractRemove(values.fileUrl as string);
    if (isDeleted) {
      setValues(prev => ({
        ...prev,
        fileUrl: '',
        downloadUrl: '',
      }));
    }
  };

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <PageHeader
        showBackButton
        variant="v2"
        title={isEditForm ? 'Edit Wallet' : 'Create New Wallet'}
        ActionComponent={() => (
          <div className={styles.header_actions}>
            <Button
              label="Cancel"
              variant="text-only"
              type="button"
              onClick={() => {
                isEditForm ? router.push(`${ROUTES.WALLET.BASE}/${walletId}`) : router.push(ROUTES.WALLET.BASE);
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
        <div className={styles.form_section}>
          <FormHeaderSnippet title="Wallet Details" icon={<BookUser />} />
          <div className={styles.form_wrapper}>
            <div className={styles.row_wrapper}>
              <Field label="Name of the Wallet" required fullWidth>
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
              <Field label="Wallet Channel" required fullWidth>
                <CarterSelect
                  options={
                    isPublisher
                      ? WALLET_CHANNELS
                      : WALLET_CHANNELS.map(el => ({
                          value: el.value,
                          label: el.label,
                          disabled: el.label !== 'On-Site',
                        }))
                  }
                  errorMessage={touched.channel && !!errors.channel ? errors.channel : ''}
                  placeholder="Select Channel"
                  value={values.channel}
                  id="channel"
                  width="100%"
                  readOnly
                  onChange={({ target }) => setFieldValue('channel', target.value)}
                />
              </Field>
            </div>
            {!isEditForm && (
              <div className={styles.funds_wrapper}>
                <CarterCheckbox
                  id="addFunds"
                  disabled={!walletPaymentMethods.length}
                  label="Add Fund to this wallet"
                  checked={!!values.isAddFundToWallet}
                  data-testid="addFundCheckbox"
                  onChange={() =>
                    setValues(prev => ({
                      ...prev,
                      isAddFundToWallet: !prev.isAddFundToWallet,
                      paymentMethod: isAdvertiser ? WalletPaymentMethod.CreditCard : '',
                      amount: '',
                    }))
                  }
                />

                {values.isAddFundToWallet && (
                  <>
                    <div className={styles.row_wrapper}>
                      <Field label="Wallet Total Fund" moreInfo={WalletEnums.WALLET_AMOUNT_TOOLTIP} fullWidth required>
                        <CarterInput
                          required
                          data-testid="walletFund"
                          name="amount"
                          type="text"
                          value={values.amount}
                          onChange={event => {
                            if (/^\d*\.?\d*$/.test(event.target.value)) {
                              setFieldValue('amount', event.target.value);
                            }
                          }}
                          iconProps={{
                            start: [
                              {
                                icon: <Typography>$</Typography>,
                              },
                            ],
                            end: [
                              {
                                icon: <Typography>USD</Typography>,
                              },
                            ],
                          }}
                          placeholder="0.00"
                          errorMessage={errors.amount}
                          adjustablePadding={{
                            start: '32px',
                            end: '45px',
                          }}
                        />
                      </Field>
                      <div className={styles.empty_div} />
                    </div>

                    <div className={styles.funds_methods_wrapper}>
                      <Field label="Payment Method" required fullWidth errorMessage={errors.paymentMethod}>
                        <CarterRadioGroup
                          value={values.paymentMethod}
                          onValueChange={value =>
                            setValues(prev => ({
                              ...prev,
                              paymentMethod: value,
                            }))
                          }
                          options={walletPaymentMethods || []}
                          radioFirst
                        />
                      </Field>
                      {values.paymentMethod === WalletPaymentMethod.Contract && (
                        <Field
                          label="Upload Contract (.pdf or .docx) with Number"
                          required
                          fullWidth
                          errorMessage={handleContractErrors()}
                        >
                          <div className={styles.contract_container}>
                            <FileUploadButton
                              fileUrl={values.fileUrl as string}
                              downloadUrl={values.downloadUrl}
                              hideDownloadIcon
                              handleFileRemove={handleFileRemove}
                              inputProps={{
                                accept: '.pdf, .docx',
                                onChange: e => {
                                  handleFileSelect(e);
                                },
                              }}
                            />

                            <CarterInput
                              type="text"
                              data-testid="ioContractNumber"
                              name="ioContractNumber"
                              maxLength={30}
                              placeholder="Enter Contract Number"
                              value={values.ioContractNumber as string}
                              onChange={handleChange}
                            />
                          </div>
                        </Field>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {isDateRangeAllowed && (
              <div className={styles.schedule_wrapper}>
                <CarterCheckbox
                  id="isScheduled"
                  label="Set Schedule for This Wallet"
                  checked={!!values.isScheduled}
                  data-testid="addScheduleCheckBox"
                  onChange={() => {
                    const startTime = DateTimeParser.tz(timeZone)
                      .utc()
                      .add(1, 'hour')
                      .set('minute', 0)
                      .set('seconds', 0)
                      .set('milliseconds', 0);
                    const endTime = DateTimeParser.tz(timeZone)
                      .add(1, 'hour')
                      .endOf('day')
                      .set('milliseconds', 0)
                      .utc();
                    setValues(prev => ({
                      ...prev,
                      isScheduled: !prev.isScheduled,
                      startDate: !prev.isScheduled ? startTime : undefined,
                      endDate: !prev.isScheduled ? endTime : undefined,
                    }));
                  }}
                />
                {values.isScheduled && (
                  <div className={styles.row_wrapper}>
                    <Field
                      label="Start and End Date"
                      fullWidth
                      moreInfo={`The dates you select will be in ${timeZone} timezone. Make sure this timezone aligns with your intended schedule`}
                    >
                      <DateRangePicker
                        value={{ startDate: values.startDate, endDate: values.endDate }}
                        disabled={isStartDateDisabled ? 'start' : undefined}
                        withTimezone
                        calendarProps={{
                          startDatePicker: {
                            minDateTime: minimumStartDate,
                          },
                          endDatePicker: {
                            minDateTime: minEndDateTime,
                          },
                        }}
                        onChange={({ startDate, endDate }) => {
                          setValues(prev => ({
                            ...prev,
                            startDate,
                            endDate,
                          }));
                        }}
                      />
                    </Field>
                    <div className={styles.empty_div} />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className={styles.form_section}>
          <FormHeaderSnippet title="Access and Permission" icon={<BookUser />} />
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
                    className={styles.selection_class}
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
      </div>
      <Drawer open={isDrawerVisible} onClose={handleDrawerClose} sx={{ zIndex: 1400 }} anchor="right">
        <TeamComposition userGroupId={selectedUserGroupId.current} onCloseClick={handleDrawerClose} />
      </Drawer>
    </form>
  );
};

WalletForm.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default WalletForm;
