import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import useSWR from 'swr';
import { getCookie } from 'cookies-next';
import { EnumIdentityType, OffsiteCohortInput, SeatResponse } from 'types';
import { ACCOUNT_ID_COOKIE } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import logger from '@/common/logger';
import { showAlert } from '@/redux/actions';
import { parseFileName } from '@/common/helpers';
import AudienceService from '@/services/audience/audience.service';
import ROUTES from '@/common/routes';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { offsiteCohortSchema } from '@/common/schemas/offsite-cohort-schema.yup';

interface UseOffsiteCohortProps {
  cohortId?: string;
  setLoadAdvertisersData: (load: boolean) => void;
}

type OffsiteCohortFormInput = Omit<OffsiteCohortInput, 'advertiserList'> & {
  channels: Array<string>;
  originalFileName: string;
  advertiserList: Array<Record<'id' | 'name', string>>;
};

export const useOffsiteCohort = ({ cohortId, setLoadAdvertisersData }: UseOffsiteCohortProps) => {
  const router = useRouter();
  const { user } = useUser();
  const audienceService = useMemo(() => new AudienceService(), []);
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const [channels, setChannels] = useState<Array<SeatResponse>>([]);

  const { isLoading: isDspLoading } = useSWR(
    { key: 'carter-seats-offsite-form', setChannels },
    () => dspChannelsService.getSeats({ filters: {} }, { silent: true }),
    {
      onSuccess: response => {
        if (!response || response.length === 0) {
          return;
        }

        const channelMap = new Map();

        response.forEach(seatResponse => {
          if (seatResponse?.channelCode && !channelMap.has(seatResponse.channelCode)) {
            channelMap.set(seatResponse.channelCode, {
              channelCode: seatResponse.channelCode,
              channelName: seatResponse.channelName,
              logoUrl: seatResponse.logoUrl,
              seats: seatResponse.seats,
            });
          }
        });

        setChannels(Array.from(channelMap.values()));
      },
    },
  );

  const [initialValues, setInitialValues] = useState<OffsiteCohortFormInput>({
    name: '',
    description: '',
    accountId: user?.accountId || '',
    isOpenToAll: true,
    advertiserList: [],
    uploadedFileUrl: '',
    originalFileName: '',
    channels: [],
    seats: [],
    identityType: EnumIdentityType.CarterId,
  });

  const offsiteCohortForm = useFormik<OffsiteCohortFormInput>({
    initialValues,
    enableReinitialize: true,
    validationSchema: offsiteCohortSchema,
    onSubmit: async () => {
      try {
        await onClickCreateOffsiteCohortHandler();
      } catch (error) {
        logger.error(error);
      }
    },
  });

  useSWR(
    () => (cohortId ? ['offsite-cohort-by-id', cohortId, setInitialValues] : null),
    ([, id]) => audienceService.getOffsiteCohortById({ id }),
    {
      onSuccess: response => {
        if (response?.id) {
          let parsedFileName = '';
          if (response.uploadedFileUrl) {
            parsedFileName = parseFileName(response.uploadedFileUrl);
          }

          setInitialValues(prev => ({
            ...prev,
            name: response.name,
            description: response.description || '',
            accountId: response.accountId,
            isOpenToAll: response.isOpenToAll,
            advertiserList: response.advertiserList?.map(adv => ({ id: adv.id, name: adv.advertiserName })) ?? [],
            channels: response.channels?.map(channel => channel.code) ?? [],
            uploadedFileUrl: response.uploadedFileUrl || '',
            originalFileName: parsedFileName,
            identityType: response.identityType || 'USER_ID',
          }));

          if (!response.isOpenToAll) {
            setLoadAdvertisersData(true);
          }
        }
      },
    },
  );

  const onClickCreateOffsiteCohortHandler = async () => {
    try {
      const accountId = getCookie(ACCOUNT_ID_COOKIE) || user?.accountId;

      const offsiteCohortInput: OffsiteCohortInput = {
        accountId: accountId as string,
        name: offsiteCohortForm.values.name,
        channels: offsiteCohortForm.values.channels,
        description: offsiteCohortForm.values.description || undefined,
        isOpenToAll: offsiteCohortForm.values.isOpenToAll,
        advertiserList: offsiteCohortForm.values.advertiserList.map(item => item.id),
        uploadedFileUrl: offsiteCohortForm.values.uploadedFileUrl,
        identityType: offsiteCohortForm.values.identityType,
      };

      let response;
      if (cohortId) {
        response = await audienceService.updateOffsiteCohort({
          id: cohortId,
          offsiteCohort: offsiteCohortInput,
        });
      } else {
        response = await audienceService.createOffsiteCohort({
          offsiteCohort: offsiteCohortInput,
        });
      }

      if (response?.id) {
        showAlert({
          title: cohortId
            ? `Unified audience ${offsiteCohortForm.values.name} updated successfully.`
            : `New unified audience ${offsiteCohortForm.values.name} created successfully.`,
          variant: 'success',
        });
        router.replace({ pathname: ROUTES.AUDIENCE.BASE, query: { tab: 'off-site cohorts' } });
        return true;
      }
    } catch (err) {
      showAlert({ title: (err as any)?.message || 'An error occurred', variant: 'danger' });
      logger.error(err);
      return false;
    }
  };

  const handleChannelToggle = (channelId: string) => {
    const prevChannels = offsiteCohortForm.values.channels ?? [];
    const isAlreadySelected = prevChannels?.includes(channelId);
    const updatedChannels = isAlreadySelected
      ? prevChannels.filter(c => c !== channelId)
      : prevChannels.concat(channelId);
    offsiteCohortForm.setFieldValue('channels', updatedChannels);
  };

  return {
    offsiteCohortForm,
    onClickCreateOffsiteCohortHandler,
    channels: {
      list: channels,
      isLoading: isDspLoading,
      handleChannelToggle,
    },
  };
};
