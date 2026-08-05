import { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { Button } from 'shyftlabs-dsl';
import { Form, Formik } from 'formik';
import { MediaPlanEntityType, OffsiteStatusType } from 'types';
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
  buildCreativeAssetUpdates,
  buildCreativeUpdateInput,
  buildOffsiteCreativeFormInitialValues,
  createOffsiteCreativeValidationSchema,
  parseAssetsFromEntityData,
  getCreativeStatusFromEntityData,
  hasEditableCreativeFormFields,
  getChangedAssetFormFieldKeys,
  isAssetMediaUrlField,
  applyEffectiveEditability,
} from '../helper/offsite-creative-form.helper';
import { getChangedEditableFormFieldKeys } from '../../helpers/dsp-translation-field.helper';
import styles from '../styles/offsite-creative-edit-form.module.scss';
import OffsiteCreativeForm from '../components/offsite-creative-form/offsite-creative-form.component';

const EditOffsiteCreativeContent: NextPageWithLayout = () => {
  const router = useRouter();
  const { query } = router;
  const { timeZone } = useAccount();
  const documentId = query.documentId as string;
  const unifiedCampaignId = query.unifiedCampaignId as string;
  const offsiteEntityService = useMemo(() => new OffsiteEntityService(), []);

  const { data } = useSWR(
    documentId ? { key: 'media-plan-entity-for-edit-offsite-creative', documentId, unifiedCampaignId } : null,
    () =>
      offsiteEntityService.getMediaPlanEntityForEdit({
        documentId,
        entityType: MediaPlanEntityType.Creative,
      }),
  );

  const translations = data?.translations || [];
  const canEditAll = Boolean(data?.canEditAll);
  const assets = useMemo(() => parseAssetsFromEntityData(data?.data), [data?.data]);
  const creativeStatus = useMemo(() => getCreativeStatusFromEntityData(data?.data), [data?.data]);
  const isCreativeAccepted = creativeStatus === OffsiteStatusType.Accepted;

  const initialValues = useMemo(
    () => buildOffsiteCreativeFormInitialValues(translations, assets, timeZone),
    [translations, assets, timeZone],
  );

  const validationSchema = useMemo(
    () => createOffsiteCreativeValidationSchema(translations, assets, { canEditAll, isCreativeAccepted }),
    [translations, assets, canEditAll, isCreativeAccepted],
  );
  const canSubmitChanges = useMemo(
    () => hasEditableCreativeFormFields(translations, assets, canEditAll, isCreativeAccepted),
    [translations, assets, canEditAll, isCreativeAccepted],
  );

  const handleFormSubmit = async (values: Record<string, unknown>) => {
    if (isCreativeAccepted) return;

    try {
      const effectiveTranslations = translations
        .map(field => applyEffectiveEditability(field, canEditAll, isCreativeAccepted))
        .filter(field => field.isEditable);
      const changedTranslationKeys = getChangedEditableFormFieldKeys(
        values,
        initialValues,
        effectiveTranslations,
        timeZone,
      );
      const effectiveNonMediaAssets = assets
        .map(asset => applyEffectiveEditability(asset, canEditAll, isCreativeAccepted))
        .filter(asset => asset.isEditable && !isAssetMediaUrlField(asset));
      const changedNonMediaAssetKeys = getChangedAssetFormFieldKeys(
        values,
        initialValues,
        effectiveNonMediaAssets,
      );
      const assetUpdates = buildCreativeAssetUpdates(values, initialValues, assets, canEditAll);
      const hasChanges =
        changedTranslationKeys.length > 0 || changedNonMediaAssetKeys.length > 0 || assetUpdates.length > 0;

      if (!hasChanges) {
        showAlert({ title: 'No changes to submit', variant: AlertVariant.INFO });
        return;
      }

      const updateInput = buildCreativeUpdateInput(
        values,
        initialValues,
        translations,
        assets,
        timeZone,
        canEditAll,
        isCreativeAccepted,
      );

      const editedCreativeResponse = await offsiteEntityService.updateMediaPlanCreative({
        documentId: data?.documentId || documentId,
        updateInput,
        ...(assetUpdates.length > 0 && { assets: assetUpdates }),
      });

      if (!editedCreativeResponse) {
        // Mutation failed at the network/GraphQL layer; global error handling already surfaced the message.
        return;
      }

      if (editedCreativeResponse.success) {
        showAlert({ title: 'Creative Updated Successfully!', variant: 'success' });
        router.replace({
          pathname: `${ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE}/${unifiedCampaignId}`,
          query: { tab: 'channel status' },
        });
        return;
      }

      showAlert({
        title: editedCreativeResponse.message || 'Failed to update creative',
        variant: AlertVariant.INFO,
      });
    } catch (error) {
      logger.error(error);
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
      {({ dirty, submitForm, isSubmitting }) => (
        <Form className={styles.container}>
          <PageHeader
            title="Edit Unified Creative"
            showBackButton
            variant="v2"
            ActionComponent={() => (
              <div className={styles.actions_container}>
                <Button size="small" variant="text-only" label="Close" onClick={handleCancel} />
                <Button
                  size="small"
                  variant="tertiary"
                  type="button"
                  label="Submit Changes"
                  disabled={!dirty || !canSubmitChanges || isCreativeAccepted || isSubmitting}
                  onClick={() => submitForm()}
                />
              </div>
            )}
          />
          <div className={styles.body_container}>
            <OffsiteCreativeForm
              entityData={data?.data}
              translations={translations}
              assets={assets}
              canEditAll={canEditAll}
              isCreativeAccepted={isCreativeAccepted}
            />
          </div>
        </Form>
      )}
    </Formik>
  );
};

EditOffsiteCreativeContent.getLayout = page => <DataLayout title="Edit Unified Creative">{page}</DataLayout>;

export default EditOffsiteCreativeContent;
