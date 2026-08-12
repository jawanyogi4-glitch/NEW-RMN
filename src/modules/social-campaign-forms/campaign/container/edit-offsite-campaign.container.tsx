import { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { Button } from 'shyftlabs-dsl';
import { Form, Formik } from 'formik';
import { MediaPlanEntityType } from 'types';
import { NextPageWithLayout } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import ROUTES from '@/common/routes';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import PageHeader from '@/components/page-header/page-header.component';
import useAccount from '@/contexts/account/account-data.hook';
import OffsiteEntityService from '@/services/offsite-entity/offsite-entity.service';
import {
  editableFormValuesToTranslations,
  applyCanEditAllToTranslations,
  editableTranslationsToFormValues,
  getChangedEditableFormFieldKeys,
  hasEditableTranslations,
} from '../../helpers/dsp-translation-field.helper';
import { createOffsiteCampaignValidationSchema } from '../../helpers/offsite-campaign-form.helper';
import styles from '../styles/offsite-campaign-edit-form.module.scss';
import OffsiteCampaignForm from '../components/offsite-campaign-form/offsite-campaign-form.component';

const EditOffsiteCampaignContent: NextPageWithLayout = () => {
  const router = useRouter();
  const { query } = router;
  const { timeZone } = useAccount();
  const documentId = query.documentId as string;
  const unifiedCampaignId = query.unifiedCampaignId as string;
  const offsiteEntityService = useMemo(() => new OffsiteEntityService(), []);

  const { data } = useSWR(
    documentId ? { key: 'media-plan-entity-for-edit', documentId, unifiedCampaignId } : null,
    () =>
      offsiteEntityService.getMediaPlanEntityForEdit({
        documentId,
        entityType: MediaPlanEntityType.Campaign,
      }),
  );

  const canEditAll = Boolean(data?.canEditAll);
  const editableFields = useMemo(
    () => applyCanEditAllToTranslations(data?.translations || [], canEditAll),
    [data?.translations, canEditAll],
  );

  const initialValues = useMemo(
    () => editableTranslationsToFormValues(editableFields, timeZone),
    [editableFields, timeZone],
  );

  const validationSchema = useMemo(() => createOffsiteCampaignValidationSchema(editableFields), [editableFields]);
  const canSubmitChanges = useMemo(() => hasEditableTranslations(editableFields), [editableFields]);

  const handleFormSubmit = async (values: Record<string, unknown>) => {
    try {
      const changedFieldKeys = getChangedEditableFormFieldKeys(values, initialValues, editableFields, timeZone);

      if (changedFieldKeys.length === 0) {
        return;
      }

      const updatedTranslations = editableFormValuesToTranslations(values, editableFields, timeZone, changedFieldKeys);

      const editedCampaignResponse = await offsiteEntityService.updateMediaPlanCampaign({
        documentId: data?.documentId || documentId,
        updateInput: updatedTranslations,
      });

      const hasSuccessfulEdit = editedCampaignResponse?.success;

      if (hasSuccessfulEdit) {
        showAlert({ title: 'Channel-Level Campaign Updated Successfully!', variant: 'success' });
        router.push({
          pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${unifiedCampaignId}`,
          query: { tab: 'channel status' },
        });
      } else {
        const errorMessage = editedCampaignResponse?.message || 'Failed to update campaign';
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
    <Formik
      initialValues={initialValues}
      validationSchema={validationSchema}
      onSubmit={handleFormSubmit}
      enableReinitialize
      validateOnChange
    >
      {({ dirty }) => (
        <Form className={styles.container}>
          <PageHeader
            title={`Edit Channel-Level Campaign`}
            showBackButton
            variant="v2"
            ActionComponent={() => (
              <div className={styles.actions_container}>
                <Button size="small" variant="text-only" label="Close" onClick={handleCancel} />
                <Button
                  size="small"
                  variant="tertiary"
                  type="submit"
                  label="Submit Changes"
                  disabled={!dirty || !canSubmitChanges}
                />
              </div>
            )}
          />
          <OffsiteCampaignForm editableFields={editableFields} dspCode={data?.dspCode} />
        </Form>
      )}
    </Formik>
  );
};

EditOffsiteCampaignContent.getLayout = page => <DataLayout title="Edit Channel-Level Campaign">{page}</DataLayout>;

export default EditOffsiteCampaignContent;
