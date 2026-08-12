import React, { useContext, useMemo, useRef, useState, useEffect } from 'react';
import { Formik, FormikHelpers, FormikProps } from 'formik';
import { useRouter } from 'next/router';
import { UnifiedCreative, UnifiedCreativeInput, VideoSourceType } from 'types';
import useSWR from 'swr';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import {
  DISPLAY_CHECKED_PLACEMENT_NEEDS_IMAGE_MESSAGE,
  DISPLAY_CHECKED_PLACEMENT_NEEDS_VIDEO_MESSAGE,
  unifiedCreativeSchema,
} from '@/common/schemas/social-creative-schema.yup';
// eslint-disable-next-line max-len
import { isUnifiedPlacementRowChecked } from '@/modules/social-campaign-forms/creative/components/unified-creative-form/common/unified-creative-placement-selection/unified-creative-placement-selection.helper';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import { AgentContextType } from '@/contexts/chat-agent/chat-agent.helper';
import { isUnifiedVideoLikeAdType } from '@/modules/social-campaign-forms/helpers/constants';
import { enrichNativeCardsConfigForDv360Submit } from '@/modules/social-campaign-forms/creative/utils/dv360-native-creative.util';
import { getDspChannelCodesFromAdItem } from '@/modules/social-campaign-forms/creative/utils/native-offsite-template.util';
import { UnifiedCreativeFormInput } from '../../helpers/creative-form-type';
import { nativePayloadPlacementRowQualifies } from '../../helpers/native-payload-placement-qualifies.util';
import {
  getUnifiedCreativeInitialValues,
  getUnifiedCreativePayload,
  UNIFIED_CREATIVE_FORM_INITIAL_VALUES,
} from '../../helpers/unified-creative-form.helper';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';

interface ICreativeFormProvider {
  onSubmit?: (values: UnifiedCreativeInput, formikHelpers: FormikHelpers<UnifiedCreativeInput>) => void;
  beforeSubmit?: (
    values: UnifiedCreativeFormInput,
    initialValues: UnifiedCreativeFormInput,
  ) => Promise<boolean>;
  onReset?: (values: UnifiedCreativeFormInput, formikHelpers: FormikHelpers<UnifiedCreativeFormInput>) => void;
  children: (props: FormikProps<UnifiedCreativeFormInput>) => React.ReactNode;
}

type TCreativeFormContext = {
  creativeId?: string;
  isViewMode?: boolean;
  isEditMode?: boolean;
};

const CreativeFormContext = React.createContext<TCreativeFormContext>({});

export { CreativeFormContext };

export const useCreativeFormContext = () => useContext(CreativeFormContext);

export const CreativeFormProvider: React.FC<ICreativeFormProvider> = props => {
  const { children, onSubmit = () => {}, beforeSubmit, onReset } = props;
  const router = useRouter();
  const { adItem } = useAdItemDetails();
  const { setChatContext } = useChatAgent();
  const creativeService = useMemo(() => new UnifiedCreativeService(), []);
  const [initialValues, setInitialValues] = useState<UnifiedCreativeFormInput>(UNIFIED_CREATIVE_FORM_INITIAL_VALUES);

  const campaignId = router.query.campaignId as string;
  const creative_id = router.query.creativeId as string;
  const adItemId = router.query.adItemId as string;

  useEffect(() => {
    if (adItem?.adType && !creative_id) {
      const fetchInitialValues = async () => {
        const adTypeSpecificValues = await getUnifiedCreativeInitialValues(undefined, { adItem });
        setInitialValues(prev => ({
          ...prev,
          ...adTypeSpecificValues,
        }));
      };
      fetchInitialValues();
    }
  }, [adItem?.adType, adItem?.updatedAt, adItem?.id, creative_id]);

  const { data: _data } = useSWR(
    creative_id
      ? {
          key: 'creative-details-for-social-creative-form-2',
          id: creative_id,
          campaignId,
          setInitialValues,
        }
      : null,
    () => creativeService.getUnifiedCreativeById({ id: creative_id || '' }),
    {
      onSuccess: async response => {
        const iValues = await getUnifiedCreativeInitialValues(response as UnifiedCreative, { adItem });
        setInitialValues(prev => {
          const values = { ...prev };
          Object.entries(iValues).forEach(([key, value]) => {
            (values as any)[key] = value === null ? undefined : value;
          });
          return values;
        });
        setChatContext({
          id: response?.id ?? '',
          name: response?.name ?? '',
          type: AgentContextType.CREATIVE,
        });
      },
    },
  );

  const formRef = useRef<FormikProps<UnifiedCreativeFormInput>>(null);

  const handleCreativeSubmit = async (
    values: UnifiedCreativeFormInput,
    formikHelpers: FormikHelpers<UnifiedCreativeFormInput>,
  ) => {
    try {
      // Require at least one placement to have an image or template; ignore missing-assets grouping
      const processedPlacementAssets = values?.placementAssets || [];

      if (values?.adType === 'DISPLAY') {
        const hasCheckedPlacementWithoutAsset = processedPlacementAssets.some(row => {
          if (!isUnifiedPlacementRowChecked(row)) return false;
          const url = typeof row?.assetUrl === 'string' ? row.assetUrl.trim() : '';
          return !url;
        });
        if (hasCheckedPlacementWithoutAsset) {
          formikHelpers.setFieldError('placementAssets', DISPLAY_CHECKED_PLACEMENT_NEEDS_IMAGE_MESSAGE);
          formikHelpers.setSubmitting(false);
          return;
        }

        const hasAtLeastOnePlacementAsset = processedPlacementAssets.some(
          item => !!item?.assetUrl && String(item.assetUrl).trim().length > 0,
        );
        if (!hasAtLeastOnePlacementAsset) {
          formikHelpers.setFieldError('placementAssets', 'Please add an image to at least one placement');
          formikHelpers.setSubmitting(false);
          return;
        }
      }

      const videoSource = values?.videoCard?.videoSourceType;
      const isVideoFileCreative =
        isUnifiedVideoLikeAdType(values?.adType) &&
        (!videoSource || videoSource === VideoSourceType.Video || videoSource === 'VIDEO');

      if (isVideoFileCreative) {
        const hasCheckedPlacementWithoutAsset = processedPlacementAssets.some(row => {
          if (!isUnifiedPlacementRowChecked(row)) return false;
          const url = typeof row?.assetUrl === 'string' ? row.assetUrl.trim() : '';
          return !url;
        });
        if (hasCheckedPlacementWithoutAsset) {
          formikHelpers.setFieldError('placementAssets', DISPLAY_CHECKED_PLACEMENT_NEEDS_VIDEO_MESSAGE);
          formikHelpers.setSubmitting(false);
          return;
        }

        const hasAtLeastOnePlacementAsset = processedPlacementAssets.some(
          item => !!item?.assetUrl && String(item.assetUrl).trim().length > 0,
        );
        if (!hasAtLeastOnePlacementAsset) {
          formikHelpers.setFieldError('placementAssets', 'Please add a video to at least one placement');
          formikHelpers.setSubmitting(false);
          return;
        }
      }

      if (values?.adType === 'NATIVE') {
        // Cards (templates) mode: imagery/copy lives under `nativeCardsConfig.cardsByKey` and is
        // serialized to `nativeCards[]` at submit time — so per-placement `assetUrl` is intentionally
        // empty here. We only require that at least one placement is selected.
        if (values.nativeAuthoringMode === 'templates') {
          const hasCheckedPlacement = processedPlacementAssets.some(row => isUnifiedPlacementRowChecked(row));
          if (!hasCheckedPlacement) {
            formikHelpers.setFieldError('placementAssets', 'Please select at least one placement');
            formikHelpers.setSubmitting(false);
            return;
          }
        } else {
          const hasCheckedPlacementWithoutAsset = processedPlacementAssets.some(row => {
            if (!isUnifiedPlacementRowChecked(row)) return false;
            return !nativePayloadPlacementRowQualifies(row);
          });
          if (hasCheckedPlacementWithoutAsset) {
            formikHelpers.setFieldError('placementAssets', DISPLAY_CHECKED_PLACEMENT_NEEDS_IMAGE_MESSAGE);
            formikHelpers.setSubmitting(false);
            return;
          }

          const hasAtLeastOnePlacementAsset = processedPlacementAssets.some(item =>
            nativePayloadPlacementRowQualifies(item),
          );
          if (!hasAtLeastOnePlacementAsset) {
            formikHelpers.setFieldError('placementAssets', 'Please add an image to at least one placement');
            formikHelpers.setSubmitting(false);
            return;
          }
        }
      }

      let submitValues = values;
      if (values.adType === 'NATIVE' && values.nativeAuthoringMode === 'templates' && values.nativeCardsConfig) {
        const checkedPlacementIds = (values.placementAssets ?? [])
          .filter(row => row?.isPlacementChecked !== false)
          .map(row => String(row?.placementId ?? '').trim())
          .filter(Boolean);
        const enrichedConfig = await enrichNativeCardsConfigForDv360Submit({
          state: values.nativeCardsConfig,
          adItemChannelCodes: getDspChannelCodesFromAdItem(adItem ?? undefined),
          placementIds: checkedPlacementIds,
        });
        if (enrichedConfig && enrichedConfig !== values.nativeCardsConfig) {
          submitValues = { ...values, nativeCardsConfig: enrichedConfig };
          formikHelpers.setFieldValue('nativeCardsConfig', enrichedConfig, false);
        }
      }

      if (beforeSubmit) {
        const confirmed = await beforeSubmit(
          submitValues,
          formRef.current?.initialValues ?? initialValues,
        );
        if (!confirmed) {
          formikHelpers.setSubmitting(false);
          return;
        }
      }

      const payload = getUnifiedCreativePayload(submitValues, adItemId);
      onSubmit(payload, formikHelpers as FormikHelpers<UnifiedCreativeInput>);
    } catch (error) {
      console.error('Error submitting creative form:', error);
      formikHelpers.setFieldError('placementAssets', 'Failed to submit creative. Please try again.');
      formikHelpers.setSubmitting(false);
    }
  };

  // since we don't have view creative details page
  const isViewMode = false;
  const isEditMode = router.pathname.includes('edit') && !!router.query.creativeId;
  const creativeId = router.query.creativeId as string;

  return (
    <CreativeFormContext.Provider value={{ isViewMode, isEditMode, creativeId }}>
      <Formik
        innerRef={formRef}
        initialValues={initialValues}
        validationSchema={unifiedCreativeSchema}
        enableReinitialize
        onReset={onReset}
        onSubmit={handleCreativeSubmit}
      >
        {children}
      </Formik>
    </CreativeFormContext.Provider>
  );
};
