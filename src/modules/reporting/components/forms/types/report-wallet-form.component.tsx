import { useEffect, useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import { TabularAutocomplete } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { Maybe, ReportType, UserAdvanced, UserType, Wallet, WalletsQueryVariables } from 'types';
import unionBy from 'lodash/unionBy';
import { TReportForm } from '@/modules/reporting/helper/report';
import { getCreateReportColumns } from '@/modules/reporting/helper/report-list.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import WalletService from '@/services/wallet/wallet.service';
import Field from '@/components/field/field.component';
import styles from '../../../styles/forms/types/report-campaign-form.module.scss';
import ReportRadioGroup from '../common/report-radio-group.component';
import ReportParentAdvertiserSelection from '../common/report-parent-advertiser-selection.component';

type WalletWithId = Wallet & { id: string };

interface IWalletReportForm {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const WalletReportForm: React.FC<IWalletReportForm> = props => {
  const { currentUser, isEditMode } = props;
  const { user } = useUser();

  const hasAccessToMultipleAdvertiser = Number(currentUser?.advertiserAccess?.advertiserIds?.length) > 1;
  const hasAccess =
    [UserType.Publisher, UserType.ApiUser].includes(user?.userType as UserType) || hasAccessToMultipleAdvertiser;

  const {
    values: { WALLET },
    errors,
    setValues,
    setFieldValue,
  } = useFormikContext<TReportForm>();

  const walletService = useMemo(() => new WalletService(), []);
  const [walletFilters, setWalletFilters] = useState<WalletsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [walletList, setWalletList] = useState<Wallet[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'walletList', walletFilters, blockAPI: WALLET.coverAllWallet },
    payload =>
      !payload.blockAPI ? walletService.getAllTypedWallets(payload.walletFilters, { silent: true }) : undefined,
    {
      onSuccess: res => {
        const modifiedData = (res?.wallets.content as Wallet[]) || [];
        setWalletList(prev => (walletFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  useEffect(() => {
    if (currentUser?.advertiserAccess?.advertiserIds?.length === 1) {
      setFieldValue('WALLET.coverAllAdvertiser', 'true');
    }
  }, [currentUser]);

  const columns = getCreateReportColumns(ReportType.Wallet);

  return (
    <div className={styles.container} data-enable-margin-top>
      <Field
        label="Report Coverage"
        errorMessage={errors.WALLET?.coverageWalletIds as string}
        moreInfo="To include all wallet data or just data of specific wallets"
      >
        <ReportRadioGroup
          options={[
            {
              label: 'All Wallets',
              value: true,
            },
            {
              label: 'Specific Wallets',
              value: false,
            },
          ]}
          value={WALLET.coverAllWallet}
          onValueChange={value => {
            setValues(prev => ({
              ...prev,
              WALLET: {
                ...prev.WALLET,
                coverAllWallet: value,
                coverAllAdvertiser: value ? true : null,
                coverageWalletIds: [],
                coverageAdvertiserIds: null,
                coverAllParentAdvertiser: value ? true : null,
                coverageParentAdvertiserIds: [],
              },
            }));
          }}
        />
        {!WALLET.coverAllWallet && (
          <div className={styles.search_container}>
            <TabularAutocomplete
              inputProps={{
                placeholder: 'Search Wallet',
              }}
              enableRowSelection
              columns={columns}
              loading={isLoading || isValidating}
              hasNextPage={Number(data?.wallets.totalCount) > Number(walletList.length)}
              options={walletList as WalletWithId[]}
              selectedOptions={WALLET.coverageWalletIds as WalletWithId[]}
              onSelectionChange={selected => setFieldValue('WALLET.coverageWalletIds', selected)}
              handleSearch={search => {
                setWalletFilters(prev => ({
                  ...prev,
                  page: 1,
                  filters: {
                    ...prev.filters,
                    search,
                  },
                }));
              }}
              onScroll={() => {
                setWalletFilters(prev => ({
                  ...prev,
                  page: Number(prev.page) + 1,
                }));
              }}
            />
          </div>
        )}
      </Field>
      {hasAccess && WALLET.coverAllWallet && (
        <ReportParentAdvertiserSelection enableBorderTop reportType={ReportType.Wallet} isEditMode={isEditMode} />
      )}
    </div>
  );
};

export default WalletReportForm;
