import { useMemo } from 'react';
import { useRouter, NextRouter } from 'next/router';
import useSWR from 'swr';
import { Button, Typography, carterColors } from 'shyftlabs-dsl';
import { Formik, useFormikContext } from 'formik';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import ROUTES from '@/common/routes';
import { ChevronLeftIcon } from '@/lib/icons';
import LabelToolTip from '@/components/tooltip/label-tooltip/label-tooltip.component';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import styles from '../styles/offsite-ad-item-edit-form.module.scss';
import { DspTranslation } from '../../types/dsp-translation.types';
import OffsiteAdItemEditForm from '../components/offsite-ad-item-edit-form.component';
import { dspTranslationsToFormValues, formValuesToDspTranslations } from '../../helpers/dsp-translation-field.helper';

interface FormHeaderProps {
  router: NextRouter;
  adItemData: any;
  handleCancel: () => void;
  campaignId: string;
}

const OffsiteAdItemFormHeader: React.FC<FormHeaderProps> = ({ router, adItemData, handleCancel, campaignId }) => {
  const { submitForm } = useFormikContext();

  return (
    <div className={styles.header_container}>
      <div className={styles.title_container}>
        <Button
          className={styles.back_actions}
          variant="tertiary"
          onClick={() =>
            router.push({
              pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${campaignId}`,
              query: { tab: 'channel status' },
            })
          }
          icon={<ChevronLeftIcon color={carterColors['brand-600']} />}
          iconPosition="left"
          size="small"
        />
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          <LabelToolTip
            buttonProps={{
              style: { color: carterColors['links-blue'] },
            }}
            label={`Edit  ${adItemData?.dspChannelName || ''} Ad Item`}
          />
        </Typography>
        <div className={styles.actions_container}>
          <Button size="small" variant="text-only" label="Back" onClick={handleCancel} />
          <Button size="small" variant="tertiary" type="button" label="Submit Changes" onClick={submitForm} />
        </div>
      </div>
    </div>
  );
};

const EditOffsiteAdItemContent: NextPageWithLayout = () => {
  const router = useRouter();
  const { query } = router;
  const adItemId = query.adItemId as string;
  const campaignId = query.campaignId as string;
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);

  // Fetch ad item data
  const { data: adItemData } = useSWR(adItemId ? ['offsite-ad-item', adItemId] : null, () =>
    adItemService.getOffsiteAdItemById({ id: parseInt(adItemId, 10) }),
  );

  const dspTranslations: DspTranslation[] = adItemData?.dspTranslations || [];
  const initialValues = useMemo(() => dspTranslationsToFormValues(dspTranslations), [dspTranslations]);

  const handleFormSubmit = async (values: Record<string, any>) => {
    try {
      const updatedTranslations = formValuesToDspTranslations(values, dspTranslations);

      const editedAdItemResponse = await adItemService.updateOffsiteAdItemById(
        {
          id: parseInt(adItemId, 10),
          updateInput: updatedTranslations,
        },
        { silent: false },
      );

      const hasSuccessfulEdit = editedAdItemResponse?.success;

      if (hasSuccessfulEdit) {
        showAlert({ title: 'Ad Item Updated Successfully!', variant: 'success' });
        router.push({
          pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${campaignId}`,
        });
      } else {
        const errorMessage = editedAdItemResponse?.message || 'Failed to update ad item';
        showAlert({ title: errorMessage, variant: AlertVariant.INFO });
      }
    } catch (error) {
      logger.error(error);
      showAlert({ title: 'Failed to update ad item', variant: AlertVariant.INFO });
    }
  };

  const handleCancel = () => {
    router.push({
      pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${campaignId}`,
    });
  };

  return (
    <Formik initialValues={initialValues} onSubmit={handleFormSubmit} enableReinitialize>
      <div className={styles.container}>
        <OffsiteAdItemFormHeader
          router={router}
          adItemData={adItemData}
          handleCancel={handleCancel}
          campaignId={campaignId}
        />
        <OffsiteAdItemEditForm dspTranslations={dspTranslations} />
      </div>
    </Formik>
  );
};

EditOffsiteAdItemContent.getLayout = page => <DataLayout title="Edit Offsite Ad Item">{page}</DataLayout>;

export default EditOffsiteAdItemContent;
