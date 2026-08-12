import useSWR from 'swr';
import { useMemo } from 'react';
import { useFormik } from 'formik';
import { AdItem, SectionType, SharedWalletInput, StatusType } from 'types';
import {
  Button as CarterButton,
  carterColors,
  CarterInput,
  SearchInput,
  Typography,
  CarterCheckbox,
  Tooltip,
} from 'shyftlabs-dsl';
import { showSnackbar } from 'carter-dsl';
import { CircularProgress } from '@/lib/material-ui';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { ChevronRightIcon, PlusIcon, WalletIcon } from '@/lib/icons';
import { LabelToolTip } from '@/components/tooltip';
import WalletService from '@/services/wallet/wallet.service';
import logger from '@/common/logger';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { createSharedWalletSchema, updateSharedWalletSchema } from '@/common/schemas/shared-wallet-schema.yup';
import styles from '../../styles/create-shared-wallet.module.scss';
import { useAdItemListForSharedWallet } from '../tabs/shared-wallet-tab/helpers/create-shared-wallet.helper';

interface ICreateSharedWallet {
  onClose: () => void;
  onApply: () => void;
  mode?: 'edit' | 'enable';
  sectionType: SectionType;
  ids: Partial<Record<'walletId' | 'sharedWalletId' | 'campaignId', string>>;
}

const CreateSharedWallet: React.FC<ICreateSharedWallet> = props => {
  const { ids = {}, mode, onClose, onApply, sectionType } = props;
  const walletService = useMemo(() => new WalletService(), []);
  const isToEnableSharedWallet = mode === 'enable';

  const { sharedWalletId, walletId = '', campaignId } = ids;

  const isEditMode = !!sharedWalletId;

  const handleFormSubmit = async (values: SharedWalletInput) => {
    try {
      if (isEditMode) {
        const response = await walletService.updateSharedWallet({
          id: sharedWalletId,
          sharedWallet: values,
          sectionType,
        });
        if (response?.updateSharedWallet?.id) {
          if (isToEnableSharedWallet) {
            await walletService.updateSharedWalletStatus({
              id: sharedWalletId,
              status: StatusType.Active,
              sectionType,
            });
          }
          showSnackbar({
            message: isToEnableSharedWallet
              ? 'Shared Wallet Enabled Successfully!'
              : 'Shared Wallet Updated Successfully!',
            type: 'success',
          });
        }
      } else {
        const response = await walletService.createSharedWallet({
          sharedWallet: values,
          sectionType,
        });
        if (response?.createSharedWallet?.id) {
          showSnackbar({
            message: 'Shared Wallet Created Successfully!',
            type: 'success',
          });
        }
      }
      onApply();
    } catch (error) {
      logger.error(error);
    }
  };

  const { values, errors, setFieldValue, setValues, handleChange, handleSubmit, isValid } =
    useFormik<SharedWalletInput>({
      initialValues: {
        name: '',
        status: StatusType.Active,
        walletId,
        adItemIds: [],
      },
      enableReinitialize: true,
      validationSchema: isEditMode ? updateSharedWalletSchema : createSharedWalletSchema,
      onSubmit: handleFormSubmit,
    });

  useSWR(
    sharedWalletId ? { key: 'shared-wallet-by-id-form', sharedWalletId } : null,
    payload => walletService.getSharedWalletById({ id: payload.sharedWalletId }),
    {
      onSuccess: response => {
        if (response?.sharedWalletById) {
          setValues(prev => ({
            ...prev,
            name: response.sharedWalletById?.name ?? '',
            adItemIds: response.sharedWalletById?.adItemIds ?? [],
          }));
        }
      },
    },
  );

  const { adItemDetailsList, expandedAdItem, list, loading, handleSearch, handleScroll, handleAdItemExpand } =
    useAdItemListForSharedWallet({
      walletId,
      sharedWalletId,
      campaignId,
      isEditMode,
    });

  const handleAdItemCheckChange = (item: AdItem, checked: boolean) => {
    if (!checked) {
      setFieldValue(
        'adItemIds',
        values.adItemIds.filter(row => row !== item.id),
      );
      return;
    }
    setFieldValue('adItemIds', values.adItemIds.concat(item.id as string));
  };

  const formConfigs = useMemo(() => {
    if (isToEnableSharedWallet) {
      return {
        title: 'Enable Shared Wallet',
        subTitle: 'Select Ad Item to enable Shared Wallet',
        ctaLabel: 'Enable',
      };
    }
    if (isEditMode) {
      return {
        title: 'Edit Shared Wallet',
        subTitle: 'Choose Ad Items to add to a Shared Wallet',
        ctaLabel: 'Confirm',
      };
    }
    return {
      title: 'Add New Shared Wallet',
      subTitle: 'Choose Ad Items to add to a Shared Wallet',
      ctaLabel: 'New Shared Wallet',
    };
  }, [isToEnableSharedWallet, isEditMode]);

  return (
    <form
      className={styles.container}
      onSubmit={handleSubmit}
      onKeyDown={e => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
          // To Restrict the form submission whenever user clicks enter on any field
          e.preventDefault();
        }
      }}
    >
      <FormHeaderSnippet
        title={formConfigs.title}
        subTitle={formConfigs.subTitle}
        icon={<WalletIcon />}
        ActionComponent={
          <div className={styles.action_container}>
            <CarterButton size="small" label="Cancel" variant="text-only" type="button" onClick={onClose} />
            <CarterButton
              label={formConfigs.ctaLabel}
              variant="primary"
              type="submit"
              size="small"
              iconPosition="left"
              icon={<PlusIcon />}
              disabled={!isValid}
            />
          </div>
        }
      />
      <div className={styles.wallet_info_container}>
        <Typography fontSize="sm" fontWeight="Bold" variant="body-large-semibold" color={carterColors['text-900']}>
          Wallet Configuration
        </Typography>
        <CarterInput
          type="text"
          placeholder="Enter Shared Wallet Name"
          name="name"
          labelProps={{
            label: 'Shared Wallet Name',
          }}
          value={values.name}
          disabled={isToEnableSharedWallet}
          onChange={handleChange}
          errorMessage={errors.name}
        />
      </div>
      {!!errors.adItemIds && (
        <div className={styles.error_container}>
          <WarningBar variant="error" label={errors.adItemIds} />
        </div>
      )}
      <div className={styles.ad_item_selection_container}>
        <div className={styles.left_section}>
          <Typography fontSize="md" fontWeight="Semibold" color={carterColors['text-900']}>
            Ad Item
          </Typography>
          <div className={styles.search_input}>
            <SearchInput placeholder="Search for Ad Item" width="100%" onSearch={handleSearch} />
          </div>
          {list.length ? (
            <div className={styles.ad_items_wrapper} onScroll={handleScroll}>
              {list.map(item => (
                <button
                  key={item?.id}
                  type="button"
                  className={styles.button_item}
                  onClick={() => handleAdItemExpand(item)}
                >
                  <CarterCheckbox
                    id={`select-ad-item-${item?.id}`}
                    onClick={e => e.stopPropagation()}
                    checked={values.adItemIds.some(rowId => rowId === item?.id)}
                    onChange={({ target }) => handleAdItemCheckChange(item as AdItem, target.checked)}
                  />
                  <div className={styles.mid_wrapper}>
                    <LabelToolTip label={item?.name ?? ''} />
                    {item?.status === StatusType.Active && (
                      <Tooltip title="Active Ad Item">
                        <div className={styles.activity_dot} />
                      </Tooltip>
                    )}
                  </div>
                  <ChevronRightIcon />
                </button>
              ))}
            </div>
          ) : !loading ? (
            <NoDataPlaceholder title="No Ad Item Found" description="Please Add Ad Items to view them here" />
          ) : null}
          {loading && (
            <div className={styles.progress_container} data-height={list.length === 0}>
              <CircularProgress size={list.length ? '18px' : '26px'} />
            </div>
          )}
        </div>
        <div className={styles.right_section}>
          {expandedAdItem?.id ? (
            <div className={styles.ad_item_details_container}>
              <Typography trimLength={30} variant="subtitle-medium" color={carterColors['text-900']}>
                {expandedAdItem?.name}
              </Typography>
              <div className={styles.ad_item_info}>
                {adItemDetailsList.map(item => (
                  <div key={item.label} className={styles.ad_item_row}>
                    <Typography fontSize="xs" fontWeight="Medium" lineHeight="md">
                      {item.label}
                    </Typography>
                    <Typography variant="body-semibold" color={carterColors['text-900']}>
                      {item.apply}
                    </Typography>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.no_data_wrapper}>
              <NoDataPlaceholder title="No Ad Item Selected" description="Please select Ad Item to view details" />
            </div>
          )}
        </div>
      </div>
    </form>
  );
};

export default CreateSharedWallet;
