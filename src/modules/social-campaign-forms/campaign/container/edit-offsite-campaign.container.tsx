import { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { Button, Typography, carterColors } from 'shyftlabs-dsl';
import { Formik, useFormikContext } from 'formik';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import ROUTES from '@/common/routes';
import { ChevronLeftIcon } from '@/lib/icons';
import LabelToolTip from '@/components/tooltip/label-tooltip/label-tooltip.component';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { DspTranslation } from '../../types/dsp-translation.types';
import OffsiteCampaignEditForm from '../components/offsite-campaign-edit-form.component';
import { dspTranslationsToFormValues, formValuesToDspTranslations } from '../../helpers/dsp-translation-field.helper';
import styles from '../styles/offsite-campaign-edit-form.module.scss';

interface FormHeaderProps {
  campaignData: any;
  handleCancel: () => void;
}

const OffsiteCampaignFormHeader: React.FC<FormHeaderProps> = ({ campaignData, handleCancel }) => {
  const { submitForm, isValid, dirty } = useFormikContext();

  return (
    <div className={styles.header_container}>
      <div className={styles.title_container}>
        <Button
          className={styles.back_actions}
          variant="tertiary"
          onClick={handleCancel}
          icon={<ChevronLeftIcon color={carterColors['brand-600']} />}
          iconPosition="left"
          size="small"
        />
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          <LabelToolTip
            buttonProps={{
              style: { color: carterColors['links-blue'] },
            }}
            label={`Edit  ${campaignData?.dspChannelName || ''} Campaign`}
          />
        </Typography>
        <div className={styles.actions_container}>
          <Button size="small" variant="text-only" label="Back" onClick={handleCancel} />
          <Button size="small" variant="tertiary" type="button" label="Submit Changes" onClick={() => submitForm()} disabled={!dirty || !isValid} />
        </div>
      </div>
    </div>
  );
};

const toSingleQueryParam = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

const EditOffsiteCampaignContent: NextPageWithLayout = () => {
  const router = useRouter();
  const { query } = router;
  const campaignId = query.campaignId as string;
  const unifiedCampaignId = toSingleQueryParam(query.id);
  const campaignService = useMemo(() => new UnifiedCampaignService(), []);

  const { data: campaignData } = useSWR(campaignId ? ['offsite-campaign', campaignId] : null, () =>
    campaignService.getOffsiteCampaignById({ id: parseInt(campaignId, 10) }),
  );

  const dspTranslations: DspTranslation[] = campaignData?.dspTranslations || [];
  const initialValues = useMemo(() => dspTranslationsToFormValues(dspTranslations), [dspTranslations]);

  const handleFormSubmit = async (values: Record<string, any>) => {
    try {
      const updatedTranslations = formValuesToDspTranslations(values, dspTranslations);

      const editedCampaignResponse = await campaignService.updateOffsiteCampaignById({
        id: parseInt(campaignId, 10),
        updateInput: updatedTranslations,
      });

      const hasSuccessfulEdit = editedCampaignResponse?.data?.updateOffsiteCampaignById?.success;

      if (hasSuccessfulEdit) {
        showAlert({ title: 'Campaign Updated Successfully!', variant: 'success' });
        router.push({
          pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${unifiedCampaignId}`,
          query: { tab: 'channel status' },
        });
      } else {
        const errorMessage =
          editedCampaignResponse?.data?.updateOffsiteCampaignById?.message || 'Failed to update campaign';
        showAlert({ title: errorMessage, variant: AlertVariant.INFO });
      }
    } catch (error) {
      logger.error(error);
      showAlert({ title: 'Failed to update campaign', variant: AlertVariant.INFO });
    }
  };

  const handleCancel = () => {
    router.push({
      pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${unifiedCampaignId}`,
      query: { tab: 'channel status' },
    });
  };

  return (
    <Formik initialValues={initialValues} onSubmit={handleFormSubmit} enableReinitialize>
      <div className={styles.container}>
        <OffsiteCampaignFormHeader campaignData={campaignData} handleCancel={handleCancel} />
        <OffsiteCampaignEditForm dspTranslations={dspTranslations} />
      </div>
    </Formik>
  );
};

EditOffsiteCampaignContent.getLayout = page => <DataLayout title="Edit Offsite Campaign">{page}</DataLayout>;

export default EditOffsiteCampaignContent;
