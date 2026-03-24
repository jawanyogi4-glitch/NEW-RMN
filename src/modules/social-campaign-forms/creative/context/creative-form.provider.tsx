import React, { useContext, useMemo, useRef, useState, useEffect } from 'react';
import { Formik, FormikHelpers, FormikProps } from 'formik';
import { UnifiedCreative, UnifiedCreativeInput } from 'types';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { unifiedCreativeSchema } from '@/common/schemas/social-creative-schema.yup';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import { AgentContextType } from '@/contexts/chat-agent/chat-agent.helper';
import { UnifiedCreativeFormInput } from '../../helpers/creative-form-type';
import {
  getUnifiedCreativeInitialValues,
  getUnifiedCreativePayload,
  UNIFIED_CREATIVE_FORM_INITIAL_VALUES,
} from '../../helpers/unified-creative-form.helper';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import { PlacementAssetItem } from '../types/creative-studio.d';

interface ICreativeFormProvider {
  onSubmit?: (values: UnifiedCreativeInput, formikHelpers: FormikHelpers<UnifiedCreativeInput>) => void;
  onReset?: (values: UnifiedCreativeFormInput, formikHelpers: FormikHelpers<UnifiedCreativeFormInput>) => void;
  children: (props: FormikProps<UnifiedCreativeFormInput>) => React.ReactNode;
}

type TCreativeFormContext = {
  creativeId?: string;
  isViewMode?: boolean;
  isEditMode?: boolean;
};

const CreativeFormContext = React.createContext<TCreativeFormContext>({});

export const useCreativeFormContext = () => useContext(CreativeFormContext);

export const CreativeFormProvider: React.FC<ICreativeFormProvider> = props => {
  const { children, onSubmit = () => {}, onReset } = props;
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
      const processedPlacementAssets = (values?.placementAsset as PlacementAssetItem[]) || [];
      const hasAtLeastOnePlacementAsset = processedPlacementAssets.some(
        item => !!item?.asset_url && String(item.asset_url).trim().length > 0,
      );

      if (!hasAtLeastOnePlacementAsset && values?.adType === 'DISPLAY') {
        formikHelpers.setFieldError('placementAsset', 'Please add an image to at least one placement');
        formikHelpers.setSubmitting(false);
        return;
      }

      const payload = getUnifiedCreativePayload(values, adItemId);
      onSubmit(payload, formikHelpers as FormikHelpers<UnifiedCreativeInput>);
    } catch (error) {
      console.error('Error submitting creative form:', error);
      formikHelpers.setFieldError('placementAsset', 'Failed to submit creative. Please try again.');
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
