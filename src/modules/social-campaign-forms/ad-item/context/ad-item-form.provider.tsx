import { Formik, FormikHelpers, FormikProps } from 'formik';
import { useMemo, useRef, useState, useEffect } from 'react';
import { UnifiedAdItemInput, StatusType } from 'types';
import useSWR from 'swr';
import { NextRouter, useRouter } from 'next/router';
import useAccount from '@/contexts/account/account-data.hook';
import ROUTES from '@/common/routes';
import { unifiedAdItemFormSchema } from '@/common/schemas/social-ad-item-schema.yup';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import { useCampaignDetails } from '../../contexts/campaign-details.provider';
import { useCampaignFormQueryHelper } from '../../campaign/helper/campaign-progress.helper';
import { getSocialAdItemInitialValues, getSocialAdItemPayload } from '../helper/social-ad-item-form.helper';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';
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
  const { adItemId } = useCampaignFormQueryHelper();
  const { timeZone } = useAccount();
  const formRef = useRef<FormikProps<UnifiedAdItemInput>>(null);
  const [initialValues, setInitialValues] = useState<UnifiedAdItemInput>({} as UnifiedAdItemInput);

  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const { campaign } = useCampaignDetails();
  const schema = useMemo(() => unifiedAdItemFormSchema(campaign, timeZone), [campaign, timeZone]);

  const { adItem, isLoading: isAdItemLoading } = useAdItemDetails();
  const { seats, isLoading: isSeatsLoading } = useSocialChannels();

  const placementChannels = useMemo(
    () => (adItem?.adAccounts?.map(a => a?.dspCode) as string[]) ?? [],
    [adItem],
  );
  const placementAdTypes = useMemo(
    () => (adItem?.adTypes?.length ? (adItem.adTypes as string[]) : adItem?.adType ? [adItem.adType as string] : []),
    [adItem],
  );

  const needsPlacements = !!(adItemId && placementChannels.length && placementAdTypes.length);

  const campaignObjective = campaign?.objective;

  const { data: preloadedPlacements } = useSWR(
    needsPlacements
      ? {
          key: 'unified-ad-slots',
          channels: placementChannels,
          adTypes: placementAdTypes,
          devices: adItem?.devices,
          campaignObjective,
        }
      : null,
    params =>
      adItemService.getUnifiedAdSlotsAdvanced(
        {
          filter: {
            channels: params.channels,
            adTypes: params.adTypes,
            deviceTypes: Array.isArray(params.devices) ? params.devices : params.devices ? [params.devices] : [],
            dealType: adItem?.dealType as string,
            ...(params.campaignObjective ? { campaignObjectives: [params.campaignObjective] } : {}),
          },
        },
        { silent: true },
      ),
  );

  useEffect(() => {
    // In edit mode, wait for adItem data before initializing
    if (adItemId && (isAdItemLoading || !adItem)) return;
    if (isSeatsLoading) return;
    // Wait for placements when the adItem has channels/adTypes configured
    if (needsPlacements && !preloadedPlacements) return;

    getSocialAdItemInitialValues(adItem, {
      timeZone,
      campaign,
      seats,
      apiPlacements: preloadedPlacements,
    }).then(iValues => {
      const safeValues = {
        ...iValues,
        name: iValues.name ?? undefined,
      };
      setInitialValues(prev => ({ ...prev, ...safeValues } as any));
    });
  }, [adItem, isAdItemLoading, adItemId, timeZone, campaign, seats, isSeatsLoading, needsPlacements, preloadedPlacements]);

  /* needs to be updated */
  const isViewMode = router.pathname.includes('view-ad-item') && !!adItemId;

  const isActiveOrDraft =
    [StatusType.Active, StatusType.Draft, StatusType.Denied].includes(adItem?.status as StatusType) || !adItemId;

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
