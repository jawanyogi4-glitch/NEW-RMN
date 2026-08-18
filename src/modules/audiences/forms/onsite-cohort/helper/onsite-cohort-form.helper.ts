import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import useSWR from 'swr';
import { showSnackbar } from 'carter-dsl';
import { onsiteCohortSchema } from '@/common/schemas/onsite-cohort-schema.yup';
import { OPERATIONS } from '@/common/constants';
import { AudienceType } from '@/models';
import { getSegmentDetailsById, createSegment, editSegment } from '@/services/audience/audience-data-weaver.service';
import useUser from '@/contexts/user-data/user-data.hook';
import useAccount from '@/contexts/account/account-data.hook';
import logger from '@/common/logger';
import { showLoader } from '@/redux/actions';
import { parseFileName } from '@/common/helpers';
import SessionStorageService, { SESSION_STORAGE_KEYS } from '@/services/storage/session-storage.service';
import AudienceService from '@/services/audience/audience.service';
import ROUTES from '@/common/routes';

const getDefaultInitialValues = (timeZone: string) => ({
  id: '',
  cohortName: '',
  description: '',
  isOpenToAll: true,
  advertiserList: [] as any,
  uploadedFileUrl: '',
  originalFileName: '',
  reactflowJson: null as any,
  sourceType: '',
  scheduleHours: 24,
  timezone: timeZone,
  segment1: '',
  operation: OPERATIONS[1].value,
  segment2: '',
});

export const useOnsiteCohortFormHelper = (cohortId?: string, audienceParsedData?: any, draftInitialized?: boolean) => {
  const router = useRouter();
  const { user } = useUser();
  const { timeZone } = useAccount();
  const audienceService = useMemo(() => new AudienceService(), []);
  const sessionStorageService = useMemo(() => new SessionStorageService(), []);
  const [fileMetaData, setFileMetaData] = useState<any>({});
  const [initialValues, setInitialValues] = useState(() => getDefaultInitialValues(timeZone));

  const cohortForm = useFormik({
    initialValues,
    enableReinitialize: true,
    validationSchema: onsiteCohortSchema,
    onSubmit: async () => {
      try {
        await onClickCreateSegmentHandler();
      } catch (error) {
        logger.error(error);
      }
    },
  });

  useSWR(
    () => (cohortId && draftInitialized && !audienceParsedData?.cohortName ? ['cohort-by-id', cohortId] : null),
    ([, id]) => getSegmentDetailsById(id as string, user?.id),
    {
      onSuccess: response => {
        const cohortData = response?.data?.detail;
        if (!cohortData) return;

        const parsedFileName = cohortData.uploaded_file_url ? parseFileName(cohortData.uploaded_file_url) : '';
        setInitialValues({
          id: '',
          cohortName: cohortData.segment_name,
          description: cohortData.description,
          isOpenToAll: cohortData.is_open_to_all,
          advertiserList: cohortData.advertiser_list?.map((adv: any) => ({ label: adv.name, value: adv.id })) ?? [],
          uploadedFileUrl: cohortData?.uploaded_file_url ?? '',
          originalFileName: parsedFileName,
          sourceType: cohortData.type,
          scheduleHours: cohortData.schedule?.schedule_every ?? 24,
          timezone: cohortData.schedule?.timezone ?? 'Etc/GMT',
          segment1: cohortData.segment1 ?? '',
          operation: cohortData.operation ?? OPERATIONS[1].value,
          segment2: cohortData.segment2 ?? '',
          reactflowJson: audienceParsedData?.reactflowJson
            ? audienceParsedData?.reactflowJson
            : cohortData.reactflow_json ?? null,
        });
      },
    },
  );

  useEffect(() => {
    if (audienceParsedData) {
      const audienceData = audienceParsedData;
      setInitialValues({
        id: '',
        cohortName: audienceData.cohortName,
        description: audienceData.description,
        isOpenToAll: audienceData.isOpenToAll,
        advertiserList: audienceData.advertiserList,
        uploadedFileUrl: '',
        originalFileName: '',
        sourceType: audienceData.sourceType,
        reactflowJson: audienceData.reactflowJson,
        scheduleHours: audienceData.scheduleHours,
        timezone: audienceData.timezone,
        segment1: audienceData.segment1,
        operation: audienceData.operation,
        segment2: audienceData.segment2,
      });
    }
  }, [audienceParsedData]);

  useEffect(() => {
    if (cohortForm.values?.uploadedFileUrl) {
      audienceService.getCohortFileMetadata({ fileId: cohortForm?.values?.uploadedFileUrl }).then(val => {
        setFileMetaData(val);
      });
    }
  }, [cohortForm.values?.uploadedFileUrl]);

  const getSegmentBaseData = (type: AudienceType) => {
    if (type === AudienceType.COMBINATION) {
      return {
        segment1: cohortForm.values.segment1,
        operation: cohortForm.values.operation,
        segment2: cohortForm.values.segment2,
      };
    }
    if (type === AudienceType.DYNAMIC) {
      return {
        reactflowJson: cohortForm.values.reactflowJson,
      };
    }
    if (type === AudienceType.CSV) {
      return {
        fileUrl: cohortForm.values.uploadedFileUrl,
      };
    }
    return {};
  };

  const onClickCreateSegmentHandler = async () => {
    try {
      showLoader(true);
      const saveFunction = cohortId ? editSegment : createSegment;
      const res: any = await saveFunction(
        cohortForm.values.sourceType,
        cohortForm.values.cohortName,
        cohortForm.values.description,
        cohortForm.values.isOpenToAll,
        cohortForm.values.advertiserList,
        user?.id as string,
        getSegmentBaseData(cohortForm.values.sourceType as AudienceType),
        {
          timezone: cohortForm.values.timezone,
          schedule_every: cohortForm.values.scheduleHours,
        },
        cohortId,
      );
      if (res.status === 201 || res.status === 200) {
        if (res.status === 201) {
          showSnackbar({
            message: `New audience ${cohortForm.values.cohortName} created successfully.`,
            type: 'success',
          });
        } else {
          setInitialValues({ ...cohortForm.values });
          showSnackbar({
            message: 'Audience updated successfully.',
            type: 'success',
          });
        }
        sessionStorageService.removeItem(SESSION_STORAGE_KEYS.AUDIENCE_WORKFLOW_DATA);
        router.replace({
          pathname: ROUTES.AUDIENCE.BASE,
          query: {
            pageNo: 1,
            pageSize: 10,
            sortBy: 'createdAt',
            sortType: '-',
            tab: 'onsite-cohorts',
          },
        });
        return true;
      } else if (res.status === 409) {
        showSnackbar({
          message: res.data.detail,
          type: 'warning',
        });
      } else {
        showSnackbar({
          message: res?.data?.detail || `Something went wrong while ${cohortId ? 'editing' : 'creating'} audience.`,
          type: 'error',
        });
      }
      return false;
    } catch (err) {
      showSnackbar({
        message: (err as any)?.message || 'An error occurred',
        type: 'error',
      });
      logger.error(err);
      return false;
    } finally {
      showLoader(false);
    }
  };

  return {
    cohortForm,
    fileMetaData,
    onClickCreateSegmentHandler,
  };
};
