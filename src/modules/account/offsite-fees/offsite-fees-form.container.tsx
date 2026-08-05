import { FormikProvider, useFormik } from 'formik';
import useSWR from 'swr';
import { useMemo, useState } from 'react';
import { OffsiteFeesInput, OffsiteSpendTierProjectionDto } from 'types';
import { PageHeader, Button, Accordion, Callout, Checkbox } from 'carter-dsl';
import { InfoIcon, PencilIcon, CircleCheck, RotateCcw, LockIcon, AlertCircleIcon } from '@/lib/icons';
import OffsiteFeesService from '@/services/offsite-fees-service/offsite-fees-service';
import { offsiteFeesValidationSchema } from '@/common/schemas/offsite-fees-schema.yup';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { showAlert, showCarterDialog } from '@/redux/actions';
import { useDialogActions } from '@/components/carter-dialog';
import { NextPageWithLayout } from '@/types/common';
import useUser from '@/contexts/user-data/user-data.hook';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import {
  buildOffsiteFeesFormValues,
  getCurrentLockedTierBadgeLabel,
  OFFSITE_FEES_HELPER_CONTENT,
} from './helper/offsite-fees.helper';
import styles from './offsite-fees-form.module.scss';
import OffsiteSpendTierProjection from './components/offsite-spend-tier-projection/offsite-spend-tier-projection.component';
import OffsiteMediaFeesTerms from './components/offsite-media-fees-terms/offsite-media-fees-terms.component';
import OffsiteCreativeHostingFees from './components/offsite-creative-hosting-fees/offsite-creative-hosting-fees.component';
import OffsitePlatformFeesTier from './components/offsite-platform-fees-tier/offsite-platform-fees-tier.component';

const CONFIRM_ACTION_ID = 'confirm';

const OffsiteFeesConfirmContent = () => {
  const { updateAction } = useDialogActions();

  return (
    <Checkbox
      label="I understand these fee changes will affect billing for this account."
      onCheckedChange={checked => {
        updateAction(CONFIRM_ACTION_ID, { disabled: !checked });
      }}
    />
  );
};

const OffsiteFeesForm: NextPageWithLayout = () => {
  const offsiteFeesService = useMemo(() => new OffsiteFeesService(), []);
  const { permission } = useUser();
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const hasOffsiteFeeEditAccess = permission?.OFFSITE_FEE?.fullAccess;
  const hasOffsiteBillingEditAccess = permission?.OFFSITE_BILLING?.fullAccess;
  const canEdit = hasOffsiteFeeEditAccess || hasOffsiteBillingEditAccess;
  const isFeeFieldsDisabled = !isEditMode || !hasOffsiteFeeEditAccess;
  const isBillingFieldsDisabled = !isEditMode || !hasOffsiteBillingEditAccess;

  const {
    isLoading: isLoadingSpendTierProjection,
    isValidating: isValidatingSpendTierProjection,
    data: spendTierProjectionData,
    mutate: mutateSpendTierProjection,
  } = useSWR({ key: 'offsite-spend-tier-projection' }, async () => {
    return offsiteFeesService.getOffsiteSpendTierProjection({}, { silent: true });
  });

  const { data: offsiteFeesData, mutate } = useSWR({ key: 'offsite-fees-form' }, async () => {
    return offsiteFeesService.getOffsiteFees({}, { silent: true });
  });

  const mutateUpdatedValues = () => {
    mutateSpendTierProjection();
    mutate();
  };
  const initialValues = useMemo(
    () => buildOffsiteFeesFormValues(offsiteFeesData?.getOffsiteFees),
    [offsiteFeesData?.getOffsiteFees],
  );

  const formik = useFormik<OffsiteFeesInput>({
    initialValues,
    enableReinitialize: true,
    validationSchema: offsiteFeesValidationSchema,
    onSubmit: values => {
      showCarterDialog({
        title: 'Confirm fee changes?',
        description:
          'You are about to update off-site fees. These changes are money-sensitive and will affect billing for this account.',
        variant: 'warning',
        icon: <AlertCircleIcon />,
        Content: OffsiteFeesConfirmContent,
        actions: [
          { id: 'cancel', children: 'Cancel', variant: 'secondary' },
          {
            id: CONFIRM_ACTION_ID,
            children: 'Save Changes',
            variant: 'primary',
            disabled: true,
            onClick: async () => {
              const response = await offsiteFeesService.upsertOffsiteFees({ input: values });

              if (response?.upsertOffsiteFees?.mediaHostingFee || response?.upsertOffsiteFees?.platformFeeTiers) {
                showAlert({ title: 'Off-site fees updated successfully', variant: AlertVariant.SUCCESS });
                setIsEditMode(false);
                mutateUpdatedValues();
              }
            },
          },
        ],
      });
    },
  });

  const { handleSubmit, resetForm, dirty, isValid } = formik;

  const currentTierBadgeLabel = useMemo(
    () => getCurrentLockedTierBadgeLabel(spendTierProjectionData?.getOffsiteSpendTierProjection?.currentTier),
    [spendTierProjectionData?.getOffsiteSpendTierProjection?.currentTier],
  );

  return (
    <FormikProvider value={formik}>
      <form className={styles.container} onSubmit={handleSubmit}>
        <PageHeader
          title="Fees & Billing"
          sticky
          breadcrumbs={[{ label: 'Settings' }, { label: 'Fees & Billing' }]}
          badge={
            currentTierBadgeLabel
              ? {
                children: currentTierBadgeLabel,
                size: 'medium',
                icon: <LockIcon size={10} />,
              }
              : undefined
          }
          actions={
            canEdit && (
              <>
                {isEditMode ? (
                  <div className={styles.edit_mode_actions}>
                    <Button
                      variant="secondary"
                      startIcon={<RotateCcw />}
                      size="small"
                      type="button"
                      onClick={() => {
                        resetForm();
                        setIsEditMode(false);
                      }}
                    />
                    <Button
                      startIcon={<CircleCheck />}
                      variant="primary"
                      size="small"
                      type="submit"
                      disabled={!dirty || !isValid}
                    >
                      Save Changes
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="secondary"
                    startIcon={<PencilIcon />}
                    size="small"
                    type="button"
                    onClick={() => setIsEditMode(true)}
                  />
                )}
              </>
            )
          }
        />
        <div className={styles.offsite_layout_container}>
          <div className={styles.offsite_sections_container}>
            <OffsiteSpendTierProjection
              loading={isLoadingSpendTierProjection || isValidatingSpendTierProjection}
              projectedData={spendTierProjectionData?.getOffsiteSpendTierProjection as OffsiteSpendTierProjectionDto}
            />
            <OffsitePlatformFeesTier
              disabled={isFeeFieldsDisabled}
              currentTierBySeat={{
                byos: spendTierProjectionData?.getOffsiteSpendTierProjection?.currentTier?.ownSeat?.tierIndex,
                carter: spendTierProjectionData?.getOffsiteSpendTierProjection?.currentTier?.carterSeat?.tierIndex,
              }}
            />
            <OffsiteMediaFeesTerms
              feeFieldsDisabled={isFeeFieldsDisabled}
              billingFieldsDisabled={isBillingFieldsDisabled}
            />
            <OffsiteCreativeHostingFees disabled={isFeeFieldsDisabled} />
          </div>
          <div className={styles.helper_container}>
            <Accordion label="How it works" defaultOpen variant="filled" icon={<InfoIcon />}>
              <div className={styles.helper_content_container}>
                {OFFSITE_FEES_HELPER_CONTENT.map(item => (
                  <Callout key={item.title} title={item.title} description={item.description} />
                ))}
              </div>
            </Accordion>
          </div>
        </div>
      </form>
    </FormikProvider>
  );
};

OffsiteFeesForm.getLayout = page => <InternalLayout head={{ title: 'Offsite Fees' }}>{page}</InternalLayout>;

export default OffsiteFeesForm;
