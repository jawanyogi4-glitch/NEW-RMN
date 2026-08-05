import { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { Button } from 'shyftlabs-dsl';
import { Form, Formik } from 'formik';
import { MediaPlanEntityType, UnifiedAdItem } from 'types';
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
  getChangedEditableFormFieldKeys,
  hasEditableTranslations,
} from '../../helpers/dsp-translation-field.helper';
import {
  buildOffsiteAdItemFormInitialValues,
  createOffsiteAdItemValidationSchema,
  isOffsiteAdItemGeolocationChanged,
  isOffsiteAdItemGeolocationKey,
  OFFSITE_AD_ITEM_GEOLOCATION_KEY,
} from '../helper/offsite-ad-item-form.helper';
import { toUnifiedGeographyInputs } from '../components/offsite-ad-item-form/common/offsite-ad-item-geolocation/offsite-ad-item-geolocation.helper';
import styles from '../styles/offsite-ad-item-edit-form.module.scss';
import OffsiteAdItemEditForm from '../components/offsite-ad-item-form/offsite-ad-item-form.component';

const EditOffsiteAdItemContent: NextPageWithLayout = () => {
  const router = useRouter();
  const { query } = router;
  const { timeZone } = useAccount();
  const documentId = query.documentId as string;
  const unifiedCampaignId = query.unifiedCampaignId as string;
  const offsiteEntityService = useMemo(() => new OffsiteEntityService(), []);

  const { data } = useSWR(
    documentId ? { key: 'media-plan-entity-for-edit-offsite-ad-item', documentId, unifiedCampaignId } : null,
    () =>
      offsiteEntityService.getMediaPlanEntityForEdit({
        documentId,
        entityType: MediaPlanEntityType.AdItem,
      }),
  );

  const canEditAll = Boolean(data?.canEditAll);
  const translations = useMemo(
    () => applyCanEditAllToTranslations(data?.translations || [], canEditAll),
    [data?.translations, canEditAll],
  );
  const unifiedAdItem = data?.data as UnifiedAdItem | undefined;

  const initialValues = useMemo(
    () => buildOffsiteAdItemFormInitialValues(translations, timeZone, unifiedAdItem),
    [translations, timeZone, unifiedAdItem],
  );

  const validationSchema = useMemo(
    () => createOffsiteAdItemValidationSchema(translations, data?.dspCode),
    [translations, data?.dspCode],
  );
  const canSubmitChanges = useMemo(() => hasEditableTranslations(translations), [translations]);

  const handleFormSubmit = async (values: Record<string, unknown>) => {
    try {
      const changedFieldKeys = getChangedEditableFormFieldKeys(values, initialValues, translations, timeZone);

      const geolocationChanged = isOffsiteAdItemGeolocationChanged(values, initialValues);
      const updateFieldKeys = changedFieldKeys.filter(key => !isOffsiteAdItemGeolocationKey(key));

      const updatedTranslations = updateFieldKeys.length
        ? editableFormValuesToTranslations(values, translations, timeZone, updateFieldKeys)
        : [];

      const editedAdItemResponse = await offsiteEntityService.updateMediaPlanAdItem({
        documentId: data?.documentId || documentId,
        updateInput: updatedTranslations,
        ...(geolocationChanged && {
          geographies: toUnifiedGeographyInputs(values[OFFSITE_AD_ITEM_GEOLOCATION_KEY]),
        }),
      });

      const hasSuccessfulEdit = editedAdItemResponse?.success;

      if (hasSuccessfulEdit) {
        showAlert({ title: 'Ad Item Updated Successfully!', variant: 'success' });
        router.replace({
          pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${unifiedCampaignId}`,
          query: { tab: 'channel status' },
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
    router.replace({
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
            title="Edit Channel-Level Ad Item"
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
          <div className={styles.body_container}>
            <OffsiteAdItemEditForm translations={translations} dspCode={data?.dspCode} />
          </div>
        </Form>
      )}
    </Formik>
  );
};

EditOffsiteAdItemContent.getLayout = page => <DataLayout title="Edit Channel-Level Ad Item">{page}</DataLayout>;

export default EditOffsiteAdItemContent;
