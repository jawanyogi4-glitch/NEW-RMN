import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { FormikProvider, useFormik } from 'formik';
import useSWR from 'swr';
import { useMemo } from 'react';
import { OffsiteFeesInput } from 'types';
import { CircleDollarSign, RotateCw } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import OffsiteFeesService from '@/services/offsite-fees-service/offsite-fees-service';
import InfoBar from '@/components/info-bar/info-bar.component';
import { offsiteFeesValidationSchema } from '@/common/schemas/offsite-fees-schema.yup';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { showAlert } from '@/redux/actions';
import {
  buildOffsiteFeesFormValues,
  OFFSITE_FEES_INFO_BANNER_MESSAGE,
  OFFSITE_FEES_INFO_BANNER_TITLE,
  OFFSITE_FEES_NO_SEATS_MESSAGE,
} from '../../helper/offsite-fees.helper';
import styles from './offsite-fees-form.module.scss';
import OffsiteFeesAccordionSkeletonList from './offsite-fees-accordion-skeleton/offsite-fees-accordion-skeleton.component';

const OffsiteFeesForm = () => {
  const offsiteFeesService = useMemo(() => new OffsiteFeesService(), []);

  const { isLoading, isValidating, mutate } = useSWR({ key: 'offsite-fees-form' }, async () => {
    return offsiteFeesService.getOffsiteFees({}, { silent: true });
  });

  const isLoadingData = isLoading || isValidating;

  const initialValues = useMemo(() => buildOffsiteFeesFormValues(), []);

  const formik = useFormik<OffsiteFeesInput>({
    initialValues,
    enableReinitialize: true,
    validationSchema: offsiteFeesValidationSchema,
    onSubmit: async values => {
      const response = await offsiteFeesService.upsertOffsiteFees({ input: values });

      if (response?.upsertOffsiteFees?.mediaHostingFee || response?.upsertOffsiteFees?.platformFeeTiers) {
        showAlert({ title: 'Off-site fees updated successfully', variant: AlertVariant.SUCCESS });
        mutate();
      }
    },
  });

  const { handleSubmit, resetForm, dirty, isValid, isSubmitting } = formik;

  return (
    <FormikProvider value={formik}>
      <form className={styles.container} onSubmit={handleSubmit}>
        <div className={styles.sticky_header}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Off-site Fees
          </Typography>
          <div className={styles.sticky_header_actions}>
            <Button
              label="Reset"
              icon={<RotateCw />}
              iconPosition="left"
              variant="text-only"
              size="small"
              type="button"
              disabled={!dirty || isLoadingData}
              onClick={() => resetForm()}
            />
            <Button
              label="Save Changes"
              variant="primary"
              size="small"
              type="submit"
              disabled={!dirty || !isValid || isLoadingData || isSubmitting}
            />
          </div>
        </div>

        <InfoBar title={OFFSITE_FEES_INFO_BANNER_TITLE} message={OFFSITE_FEES_INFO_BANNER_MESSAGE} />

        <FormCardLayout
          headerProps={{
            title: 'Media Fees',
            subTitle: 'Set a single percentage rate per channel. Calculated on ad delivery cost.',
            icon: <CircleDollarSign />,
          }}
        >
          {isLoadingData ? (
            <OffsiteFeesAccordionSkeletonList idPrefix="media-fees" />
          ) : (
            <div className={styles.layout_info_banner}>
              <InfoBar message={OFFSITE_FEES_NO_SEATS_MESSAGE} hideShadow />
            </div>
          )}
        </FormCardLayout>

        <FormCardLayout
          headerProps={{
            title: 'Platform Fees',
            subTitle:
              'Configure tiered percentage rates based on cumulative ad delivery cost per channel. Lower tiers auto-fill as spend increases.',
            icon: <CircleDollarSign />,
          }}
        >
          {isLoadingData ? (
            <OffsiteFeesAccordionSkeletonList idPrefix="platform-fees" />
          ) : (
            <div className={styles.layout_info_banner}>
              <InfoBar message={OFFSITE_FEES_NO_SEATS_MESSAGE} hideShadow />
            </div>
          )}
        </FormCardLayout>
      </form>
    </FormikProvider>
  );
};

export default OffsiteFeesForm;
