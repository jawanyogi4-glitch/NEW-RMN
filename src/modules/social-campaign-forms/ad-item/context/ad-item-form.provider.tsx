import { Formik, FormikHelpers, FormikProps } from 'formik';
import { useMemo, useRef, useState } from 'react';
import { UnifiedAdItemInput, StatusType } from 'types';
import useSWR from 'swr';
import { NextRouter, useRouter } from 'next/router';
import useAccount from '@/contexts/account/account-data.hook';
import ROUTES from '@/common/routes';
import { unifiedAdItemFormSchema } from '@/common/schemas/social-ad-item-schema.yup';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { useCampaignDetails } from '../../contexts/campaign-details.provider';
import { useCampaignFormQueryHelper } from '../../campaign/helper/campaign-progress.helper';
import { getSocialAdItemInitialValues, getSocialAdItemPayload } from '../helper/social-ad-item-form.helper';
import { AdItemFormStatusProvider } from './ad-item-status.provider';

interface ISocialAdItemFormProvider {
  onSubmit?: (values: UnifiedAdItemInput, formikHelpers: FormikHelpers<UnifiedAdItemInput>) => void;
  onReset?: (values: UnifiedAdItemInput, formikHelpers: FormikHelpers<UnifiedAdItemInput>) => void;
  children: (props: FormikProps<UnifiedAdItemInput>) => React.ReactNode;
}

const isEditMode = (router: NextRouter, adItemId?: string): boolean => {
  const { pathname, query } = router;
  const activeStep = Number(query.step);
  if (pathname.includes(ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_CREATE)) {
    return !!adItemId && activeStep === 1;
  }
  if (pathname.includes(ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_EDIT)) {
    return true;
  }
  if (pathname.includes(ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_CREATE)) {
    return !!adItemId && activeStep === 0;
  }
  return false;
};

const AdItemFormProvider: React.FC<ISocialAdItemFormProvider> = props => {
  const { children, onReset, onSubmit = () => {} } = props;
  const router = useRouter();
  const { adItemId, campaignId } = useCampaignFormQueryHelper();
  const { timeZone } = useAccount();
  const formRef = useRef<FormikProps<UnifiedAdItemInput>>(null);
  const [initialValues, setInitialValues] = useState<UnifiedAdItemInput>({});

  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const { campaign } = useCampaignDetails();
  const schema = useMemo(() => unifiedAdItemFormSchema(campaign, timeZone), [campaign, timeZone]);

  const { data } = useSWR(
    {
      key: 'social-ad-item-details',
      id: adItemId,
      campaign,
      campaignId,
      timeZone,
      setInitialValues,
    },
    payload =>
      payload.id
        ? adItemService.getAdItemById({
            id: payload.id,
          })
        : undefined,
    {
      onSuccess: async response => {
        const iValues = await getSocialAdItemInitialValues(response?.data?.getUnifiedAdItem as any, {
          timeZone,
          campaign,
        });
        // Convert null name to undefined to match the expected type
        const safeValues = {
          ...iValues,
          name: iValues.name ?? undefined,
        };
        setInitialValues(prev => ({ ...prev, ...safeValues } as any));
      },
    },
  );

  /* needs to be updated */
  const isViewMode = router.pathname.includes('view-ad-item') && !!adItemId;

  const isActiveOrDraft =
    [StatusType.Active, StatusType.Draft, StatusType.Denied].includes(
      data?.data?.getUnifiedAdItem?.status as StatusType,
    ) || !adItemId;

  const validateForm = (values: UnifiedAdItemInput, formikHelpers: FormikHelpers<UnifiedAdItemInput>) => {
    const payload = getSocialAdItemPayload(values, campaign, { timeZone });
    onSubmit(payload, formikHelpers);
  };

  return (
    <AdItemFormStatusProvider value={{ isEditMode: isEditMode(router, adItemId), isViewMode, isActiveOrDraft }}>
      <Formik
        initialValues={initialValues}
        innerRef={formRef}
        validationSchema={schema}
        enableReinitialize
        validateOnChange
        validateOnMount
        onReset={onReset}
        onSubmit={validateForm}
      >
        {children}
      </Formik>
    </AdItemFormStatusProvider>
  );
};

export default AdItemFormProvider;
