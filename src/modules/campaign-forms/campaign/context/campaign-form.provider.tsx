import React, { useEffect, useMemo, useState } from 'react';
import { Formik, FormikHelpers } from 'formik';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import CampaignService from '@/services/campaign/campaign.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { campaignSchema } from '@/common/schemas/campaign-schema.yup';
import useCarterFormTracking from '@/contexts/form-tracking/carter-form-tracking.hook';
import { ICampaignFormProvider, CampaignFormInput } from '../../helpers/campaign-form.type';

export const CampaignFormProvider: React.FC<ICampaignFormProvider> = props => {
  const { children, onSubmit = () => {}, onReset } = props;
  const router = useRouter();
  const { user } = useUser();
  const campaignService = useMemo(() => new CampaignService(), []);
  const [initialValues, setInitialValues] = useState<CampaignFormInput>({
    name: '',
    advertiserName: '',
    advertiserId: '',
    ownerName: `${user?.name} (You)` || '',
  });
  useCarterFormTracking();
  const { data } = useSWR({ key: 'campaign-details-by-id', id: router.query.campaignId as string }, payload =>
    payload.id ? campaignService.getCampaignById(payload.id) : undefined,
  );

  useEffect(() => {
    const campaign = data?.data?.campaignById;
    if (campaign) {
      const ownerName = `${campaign.owner} ${campaign.ownerId === user?.id ? '(You)' : ''}`;
      setInitialValues(prev => ({
        ...prev,
        name: campaign?.name as string,
        advertiserId: campaign.advertiserId as string,
        advertiserName: campaign.advertiserName as string,
        ownerName,
      }));
    }
  }, [user, data]);

  const handleCampaignSubmit = (values: CampaignFormInput, formikHelpers: FormikHelpers<CampaignFormInput>) => {
    delete values.ownerName;
    delete values.advertiserName;
    onSubmit(values, formikHelpers);
  };

  return (
    <Formik
      validationSchema={campaignSchema}
      initialValues={initialValues}
      enableReinitialize
      onReset={onReset}
      onSubmit={handleCampaignSubmit}
    >
      {children}
    </Formik>
  );
};
