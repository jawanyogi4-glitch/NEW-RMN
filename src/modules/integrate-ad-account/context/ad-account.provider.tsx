import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Formik } from 'formik';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { ChannelCode } from 'types';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { getUnifiedAccountSchema, getCarterAccountSchema } from '@/common/schemas/ad-account.schema.yup';
import { DspAccountFormInput, IAdAccountProvider } from '../helper/ad-account-form.types';

interface AdAccountContextType {
  channelCode: string;
  isEditingIntegrationAccount: boolean;
}

const AdAccountContext = createContext<AdAccountContextType | undefined>(undefined);

export const useAdAccountContext = () => {
  const context = useContext(AdAccountContext);
  if (!context) {
    throw new Error('useAdAccountContext must be used within AdAccountProvider');
  }
  return context;
};

export const AdAccountProvider: React.FC<IAdAccountProvider> = props => {
  const { children, onSubmit = () => {}, onReset = () => {}, channelCode: channelCodeProp, editData } = props;
  const { query } = useRouter();
  const channelCode = channelCodeProp || (query?.id as string);
  /** Aligns with seat drawer edit mode and integrate edit route so `adAccountSecret` stays optional when editing. */
  const isEditingIntegrationAccount = Boolean(query?.adAccountId || (editData?.id && editData?.seatId));
  const [initialValues, setInitialValues] = useState<DspAccountFormInput>({
    orgName: '',
    adAccountId: '',
    pixelId: '',
    channelCode: channelCode,
    adAccountSecret: '',
    allowAllBrands: false,
    brandIds: [],
    metadata: {
      yahooAdvertiserId: '',
      instagramAccountId: '',
      facebookPageId: '',
      snapAdAccount: '',
      snapProfileId: '',
      dv360AdvertiserId: '',
    },
    seatId: '',
    seatDescription: '',
    tikTokAdvertiserId: '',
    seedId: '',
    walmartOnsiteAdvertiserId: '',
    walmartOnsiteKeyVersion: '',
    walmartOnsitePrivateKey: '',
    isCarterAdAccount: false,
  });

  const dspService = useMemo(() => new DSPChannelsService(), []);

  const { data: sitemapConfig, isLoading: isSitemapLoading } = useSWR(
    { key: 'offsite-sitemap-config', channelCode },
    () =>
      dspService.findOffsiteSitemap(
        {
          page: 'INTEGRATION',
          filter: {
            dspCode: channelCode,
          },
        },
        { silent: true },
      ),
    { revalidateOnFocus: false },
  );

  const { data } = useSWR(
    {
      key: 'ad-account-details',
      id: editData?.id || (query?.adAccountId as string),
    },
    payload => (payload.id ? dspService.getAdAccountById({ id: payload.id }) : undefined),
    { revalidateOnFocus: false },
  );

  useEffect(() => {
    const adAccount = editData || data;
    if (adAccount) {
      setInitialValues(prev => ({
        ...prev,
        orgName: adAccount?.orgName as string,
        adAccountId: adAccount?.adAccountId as string,
        pixelId: adAccount?.pixelId as string,
        channelCode: channelCode,
        adAccountSecret: '',
        logoUrl: adAccount?.logoUrl || '',
        allowAllBrands: adAccount?.brands?.length && adAccount?.brands?.length > 0 ? false : true,
        brandIds: adAccount?.brands?.map((user: any) => {
          return {
            id: user.id,
            label: user.name,
            value: user.id,
          };
        }) as any[],
        metadata: {
          yahooAdvertiserId: adAccount?.metadata?.yahooAdvertiserId || data?.metadata?.yahooAdvertiserId || '',
          instagramAccountId: adAccount?.metadata?.instagramAccountId || data?.metadata?.instagramAccountId || '',
          facebookPageId: adAccount?.metadata?.facebookPageId || data?.metadata?.facebookPageId || '',
          snapAdAccount: (adAccount?.metadata as any)?.snapAdAccount || data?.metadata?.snapAdAccount || '',
          snapProfileId: (adAccount?.metadata as any)?.snapProfileId || data?.metadata?.snapProfileId || '',
          dv360AdvertiserId:
            adAccount?.metadata?.dv360AdvertiserId || data?.metadata?.dv360AdvertiserId || '',
        },
        seatId: adAccount?.seatId || '',
        seedId: (adAccount?.metadata as any)?.seedId || data?.metadata?.seedId || '',
        tikTokAdvertiserId: (adAccount?.metadata as any)?.tikTokAdvertiserId || data?.metadata?.tikTokAdvertiserId || '',
        walmartOnsiteAdvertiserId: (adAccount?.metadata as any)?.walmartOnsiteAdvertiserId || data?.metadata?.walmartOnsiteAdvertiserId || '',
        walmartOnsiteKeyVersion: (adAccount?.metadata as any)?.walmartOnsiteKeyVersion || data?.metadata?.walmartOnsiteKeyVersion || '',
        walmartOnsitePrivateKey: (adAccount?.metadata as any)?.walmartOnsitePrivateKey || data?.metadata?.walmartOnsitePrivateKey || '',
        seatDescription: adAccount?.seatDescription || '',
        isCarterAdAccount: adAccount?.isCarterAdAccount || false,
      }));
    }
  }, [data, channelCode, editData]);

  const handleFormSubmit = (values: DspAccountFormInput, formikHelpers: any) => {
    if (channelCode === ChannelCode?.CarterDsp) {
      const { seatId, seatDescription, brandIds, channelCode } = values;
      onSubmit(
        { seatId, seatDescription, brandIds, isCarterAdAccount: true, channelCode } as DspAccountFormInput,
        formikHelpers,
      );
    } else {
      onSubmit(values, formikHelpers);
    }
  };

  return (
    <AdAccountContext.Provider value={{ channelCode, isEditingIntegrationAccount }}>
      <Formik
        initialValues={initialValues}
        validationSchema={
          channelCode === ChannelCode?.CarterDsp
            ? getCarterAccountSchema(sitemapConfig, isSitemapLoading, isEditingIntegrationAccount)
            : getUnifiedAccountSchema(isEditingIntegrationAccount, sitemapConfig, isSitemapLoading)
        }
        enableReinitialize
        onSubmit={handleFormSubmit}
        onReset={onReset}
        id="ad-account-form"
      >
        {children}
      </Formik>
    </AdAccountContext.Provider>
  );
};
