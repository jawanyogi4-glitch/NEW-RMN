import { useCallback, useEffect, useMemo, useRef } from 'react';
import useSWR from 'swr';
import { useFormik } from 'formik';
import {
  Badge,
  Callout,
  Checkbox,
  Chip,
  NumericDisplay,
  OverflowList,
  SearchField,
  TextField,
  Typography,
  carterColors,
} from 'carter-dsl';
import { AdItem, SectionType, SharedWalletInput, StatusType } from 'types';
import { CircularProgress } from '@/lib/material-ui';
import { ChevronRightIcon, WalletIcon } from '@/lib/icons';
import { CarterDialog, useDialogActions } from '@/components/carter-dialog';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { toTitleCase } from '@/common/helpers';
import logger from '@/common/logger';
import { createSharedWalletSchema, updateSharedWalletSchema } from '@/common/schemas/shared-wallet-schema.yup';
import { showAlert } from '@/redux/actions';
import WalletService from '@/services/wallet/wallet.service';
import { useAdItemListForSharedWallet } from '@/modules/wallet-details/components/tabs/shared-wallet-tab/helpers/create-shared-wallet.helper';
import { getStatusChipIntent } from '../shared-wallet-details-drawer/helpers/shared-wallet-details-drawer.helper';
import styles from './shared-wallet-form-dialog.module.scss';

const CANCEL_ACTION_ID = 'cancel-shared-wallet';
const SUBMIT_ACTION_ID = 'submit-shared-wallet';

interface ISharedWalletFormDialog {
  open: boolean;
  onClose: () => void;
  onApply: () => void;
  mode?: 'edit' | 'enable';
  sectionType: SectionType;
  ids: Partial<Record<'walletId' | 'sharedWalletId' | 'campaignId', string>>;
}

type SharedWalletFormDialogContentProps = Omit<ISharedWalletFormDialog, 'open'>;

const SharedWalletFormDialogContent = ({
  ids = {},
  mode,
  onClose,
  onApply,
  sectionType,
}: SharedWalletFormDialogContentProps) => {
  const walletService = useMemo(() => new WalletService(), []);
  const { updateAction } = useDialogActions();
  const isToEnableSharedWallet = mode === 'enable';
  const { sharedWalletId, walletId = '', campaignId } = ids;
  const isEditMode = !!sharedWalletId;
  const submitHandlerRef = useRef<() => void>(() => undefined);

  const handleFormSubmit = async (formValues: SharedWalletInput) => {
    try {
      if (isEditMode) {
        const response = await walletService.updateSharedWallet({
          id: sharedWalletId,
          sharedWallet: formValues,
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
          showAlert({
            title: isToEnableSharedWallet
              ? 'Shared Wallet Enabled Successfully!'
              : 'Shared Wallet Updated Successfully!',
            variant: 'success',
          });
        }
      } else {
        const response = await walletService.createSharedWallet({
          sharedWallet: formValues,
          sectionType,
        });
        if (response?.createSharedWallet?.id) {
          showAlert({
            title: 'Shared Wallet Created Successfully!',
            variant: 'success',
          });
        }
      }
      onApply();
    } catch (error) {
      logger.error(error);
    }
  };

  const validationSchema = useMemo(
    () => (isEditMode ? updateSharedWalletSchema : createSharedWalletSchema),
    [isEditMode],
  );

  const { values, errors, setFieldValue, setValues, handleChange, handleSubmit, submitCount } =
    useFormik<SharedWalletInput>({
      initialValues: {
        name: '',
        status: StatusType.Active,
        walletId,
        adItemIds: [],
      },
      enableReinitialize: true,
      validationSchema,
      onSubmit: handleFormSubmit,
    });

  const isFormValid = validationSchema.isValidSync(values);
  const showErrors = submitCount > 0;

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

  const { expandedAdItem, list, loading, handleSearch, handleScroll, handleAdItemExpand } =
    useAdItemListForSharedWallet({
      walletId,
      sharedWalletId,
      campaignId,
      isEditMode,
    });

  const formConfigs = useMemo(() => {
    if (isToEnableSharedWallet) {
      return { ctaLabel: 'Enable' };
    }
    if (isEditMode) {
      return { ctaLabel: 'Confirm' };
    }
    return { ctaLabel: 'Create new shared wallet' };
  }, [isToEnableSharedWallet, isEditMode]);

  submitHandlerRef.current = () => handleSubmit();

  useEffect(() => {
    updateAction(CANCEL_ACTION_ID, {
      onClick: onClose,
    });
    updateAction(SUBMIT_ACTION_ID, {
      children: formConfigs.ctaLabel,
      disabled: !isFormValid,
      onClick: () => submitHandlerRef.current(),
    });
  }, [formConfigs.ctaLabel, isFormValid, onClose, updateAction]);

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

  const handleSearchChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      handleSearch(event.target.value.trim());
    },
    [handleSearch],
  );

  const leftDetails = useMemo(() => {
    if (!expandedAdItem) return [];
    return [
      {
        label: 'Platform',
        value: (
          <OverflowList
            items={expandedAdItem.platformsMapping ?? []}
            getLabel={item => item?.name ?? ''}
            variant="body-medium"
            color={carterColors['text-primary']}
            emptyLabel="--"
            noWrap
          />
        ),
      },
      {
        label: 'Ad Type',
        value: (
          <Typography variant="body-medium" color={carterColors['text-primary']}>
            {expandedAdItem.type || '--'}
          </Typography>
        ),
      },
      {
        label: 'Ad Size',
        value: (
          <OverflowList
            items={expandedAdItem.adSize ?? []}
            getLabel={item => item ?? ''}
            variant="body-medium"
            color={carterColors['text-primary']}
            emptyLabel="--"
            noWrap
          />
        ),
      },
      {
        label: 'Page Type',
        value: (
          <OverflowList
            items={expandedAdItem.pageType ?? []}
            getLabel={item => item ?? ''}
            variant="body-medium"
            color={carterColors['text-primary']}
            emptyLabel="--"
            noWrap
          />
        ),
      },
      {
        label: 'Status',
        value: expandedAdItem.status ? (
          <Chip
            label={toTitleCase(expandedAdItem.status)}
            intent={getStatusChipIntent(expandedAdItem.status)}
            size="small"
          />
        ) : (
          <Typography variant="body-medium" color={carterColors['text-primary']}>
            --
          </Typography>
        ),
      },
    ];
  }, [expandedAdItem]);

  const rightDetails = useMemo(() => {
    if (!expandedAdItem) return [];
    return [
      {
        label: 'Available Balance',
        value: (
          <NumericDisplay
            value={Number(expandedAdItem.totalBudget) - Number(expandedAdItem.adSpent)}
            fallback="$0"
            trimTo={2}
            mode="currency"
            variant="body-medium"
            color={carterColors['text-primary']}
          />
        ),
      },
      {
        label: 'Total Budget',
        value: (
          <NumericDisplay
            value={Number(expandedAdItem.totalBudget)}
            fallback="$0"
            trimTo={2}
            mode="currency"
            variant="body-medium"
            color={carterColors['text-primary']}
          />
        ),
      },
      {
        label: 'Advertiser Name',
        value: (
          <Typography variant="body-medium" color={carterColors['text-primary']}>
            {expandedAdItem.advertiserName || '--'}
          </Typography>
        ),
      },
    ];
  }, [expandedAdItem]);

  return (
    <form
      className={styles.container}
      onSubmit={handleSubmit}
      onKeyDown={e => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
          e.preventDefault();
        }
      }}
    >
      <TextField
        name="name"
        value={values.name}
        disabled={isToEnableSharedWallet}
        onChange={handleChange}
        placeholder="Enter name for this shared wallet"
        label={{ label: 'Shared Wallet Name', required: true }}
        validationState={showErrors && errors.name ? 'error' : 'none'}
        helperText={showErrors ? errors.name : undefined}
      />

      {showErrors && !!errors.adItemIds && <Callout title={errors.adItemIds} variant="danger" />}

      <div className={styles.selection_panel}>
        <div className={styles.left_section}>
          <div className={styles.search_wrapper}>
            <SearchField placeholder="Search ad item" debounceMs={500} onChange={handleSearchChange} />
          </div>

          {list.length > 0 && (
            <div className={styles.ad_items_list} onScroll={handleScroll}>
              {list.map(item => {
                const isChecked = values.adItemIds.includes(item?.id as string);
                const isExpanded = expandedAdItem?.id === item?.id;
                const isActive = item?.status === StatusType.Active;

                return (
                  <button
                    key={item?.id}
                    type="button"
                    className={styles.ad_item_row}
                    data-selected={isChecked || isExpanded}
                    onClick={() => handleAdItemExpand(item)}
                  >
                    <Checkbox
                      className={styles.checkbox}
                      label={
                        <Typography variant="body-strong" color={carterColors['text-secondary']} length={35}>
                          {item?.name}
                        </Typography>
                      }
                      checked={isChecked}
                      size="medium"
                      onClick={e => e.stopPropagation()}
                      onCheckedChange={checked => handleAdItemCheckChange(item as AdItem, checked)}
                    />
                    {isActive && (
                      <Badge status="brand" emphasis="bold" size="small">
                        Active
                      </Badge>
                    )}
                    <span className={styles.chevron} data-active={isExpanded}>
                      <ChevronRightIcon size={18} />
                    </span>
                  </button>
                );
              })}
              {loading && (
                <div className={styles.load_more}>
                  <CircularProgress size="18px" />
                </div>
              )}
            </div>
          )}

          {list.length === 0 && loading && (
            <div className={styles.progress_container}>
              <CircularProgress size="26px" />
            </div>
          )}

          {list.length === 0 && !loading && (
            <div className={styles.empty_list}>
              <NoDataPlaceholder
                title="No Ad Item Found"
                animated
                description="Please Add Ad Items to view them here"
              />
            </div>
          )}
        </div>

        <div className={styles.right_section}>
          {expandedAdItem?.id ? (
            <div className={styles.details_card}>
              <Typography variant="heading-medium" length={40} color={carterColors['text-primary']}>
                {expandedAdItem?.name}
              </Typography>
              <div className={styles.details_grid}>
                <div className={styles.details_column}>
                  {leftDetails.map(item => (
                    <div key={item.label} className={styles.detail_field}>
                      <Typography variant="label-default" color={carterColors['text-tertiary']}>
                        {item.label}
                      </Typography>
                      <div className={styles.detail_value}>{item.value}</div>
                    </div>
                  ))}
                </div>
                <div className={styles.details_column}>
                  {rightDetails.map(item => (
                    <div key={item.label} className={styles.detail_field}>
                      <Typography variant="label-default" color={carterColors['text-tertiary']}>
                        {item.label}
                      </Typography>
                      <div className={styles.detail_value}>{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.empty_details}>
              <NoDataPlaceholder
                title="No Ad Item Selected"
                animated
                description="Please select Ad Item to view details"
              />
            </div>
          )}
        </div>
      </div>
    </form>
  );
};

const SharedWalletFormDialog = ({ open, onClose, onApply, mode, sectionType, ids }: ISharedWalletFormDialog) => {
  const isToEnableSharedWallet = mode === 'enable';
  const isEditMode = !!ids.sharedWalletId;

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
      title: 'Add new shared wallet',
      subTitle: 'Choose Ad Items to add to a Shared Wallet',
      ctaLabel: 'Create new shared wallet',
    };
  }, [isToEnableSharedWallet, isEditMode]);

  return (
    <CarterDialog
      open={open}
      onClose={onClose}
      width="xlg"
      icon={<WalletIcon />}
      title={formConfigs.title}
      description={formConfigs.subTitle}
      actions={[
        {
          id: CANCEL_ACTION_ID,
          children: 'Cancel',
          variant: 'secondary',
          onClick: onClose,
        },
        {
          id: SUBMIT_ACTION_ID,
          children: formConfigs.ctaLabel,
          variant: 'primary',
          disabled: true,
        },
      ]}
    >
      <SharedWalletFormDialogContent
        ids={ids}
        mode={mode}
        sectionType={sectionType}
        onClose={onClose}
        onApply={onApply}
      />
    </CarterDialog>
  );
};

export default SharedWalletFormDialog;
