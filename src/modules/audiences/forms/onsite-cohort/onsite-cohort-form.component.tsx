import type { UrlObject } from 'url';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import {
  Button,
  PageHeader,
  SectionCard,
  RadioGroup,
  Select,
  Typography,
  carterColors,
  type PageHeaderBreadcrumb,
  type SelectOption,
} from 'carter-dsl';
import { DatabaseZapIcon } from '@/lib/icons/index';
import { getSegmentNames } from '@/services/audience/audience-data-weaver.service';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { isValidAssetURL } from '@/common/helpers';
import { OPERATIONS, PROJECT_SCHEDULE_HOURS } from '@/common/constants';
import { AudienceType, SegmentBase } from '@/models';
import DateTimeParser from '@/lib/date-time-parser';
import ROUTES from '@/common/routes';
import SessionStorageService, { SESSION_STORAGE_KEYS } from '@/services/storage/session-storage.service';
import AudienceService from '@/services/audience/audience.service';
import logger from '@/common/logger';
import { useClearAudienceDraftOnNavigate } from '@/modules/audiences/helper/audiences.helper';
import { AudienceDetailsSection } from '@/modules/audiences/forms/shared/audience-details-section/audience-details-section.component';
import { CohortAccessPermissionsSection } from '@/modules/audiences/forms/shared/cohort-access-permissions-section/cohort-access-permissions-section.component';
import { CsvFileUpload } from '@/modules/audiences/forms/shared/csv-file-upload/csv-file-upload.component';
import { deleteCohortMediaFiles } from '@/modules/audiences/forms/shared/csv-file-upload/csv-file-upload.helper';
import { getTouchedFieldError } from '@/common/form-helper';
import { useOnsiteCohortFormHelper } from './helper/onsite-cohort-form.helper';
import styles from './onsite-cohort-form.module.scss';

interface OnsiteCohortFormProps {
  cohortId?: string;
  title: string;
  description: string;
  breadcrumbs: PageHeaderBreadcrumb[];
  onBack: () => void;
}

const SOURCE_TYPE_OPTIONS = [
  { label: 'Upload a CSV File', value: AudienceType.CSV },
  { label: 'Create a Dynamic Audience', value: AudienceType.DYNAMIC },
  { label: 'Combination of Audiences', value: AudienceType.COMBINATION },
];

const SCHEDULE_HOUR_OPTIONS: SelectOption[] = PROJECT_SCHEDULE_HOURS.map(option => ({
  label: option.label,
  value: String(option.value),
}));

const toSelectList = (options: SelectOption[]) => ({ options, totalCount: options.length });

const OnsiteCohortForm: React.FC<OnsiteCohortFormProps> = ({ cohortId, title, description, breadcrumbs, onBack }) => {
  const router = useRouter();
  const { showAlert } = useAlert();
  const sessionStorageService = useMemo(() => new SessionStorageService(), []);
  const audienceService = useMemo(() => new AudienceService(), []);
  const [audienceParsedData, setAudienceParsedData] = useState<any>(null);
  const [draftInitialized, setDraftInitialized] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{ url: string; fileName: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const filesToRemove = useRef<string[]>([]);

  const { cohortForm, fileMetaData, onClickCreateSegmentHandler } = useOnsiteCohortFormHelper(
    cohortId,
    audienceParsedData,
    draftInitialized,
  );

  const isCombinationSource = cohortForm.values.sourceType === AudienceType.COMBINATION;
  const { data: segmentNames } = useSWR<SegmentBase[] | undefined>(isCombinationSource ? 'segmentNames' : null, () =>
    getSegmentNames('', { silent: true }),
  );

  const segmentOptions = useMemo<SelectOption[]>(
    () =>
      (segmentNames ?? [])
        .filter(segment => segment.type !== AudienceType.CSV)
        .map(segment => ({ label: segment.name, value: segment.id })),
    [segmentNames],
  );

  const fieldError = (field: keyof typeof cohortForm.values) =>
    getTouchedFieldError(cohortForm.touched, cohortForm.errors, field);

  useEffect(() => {
    const workflowData = sessionStorageService.getItem(SESSION_STORAGE_KEYS.AUDIENCE_WORKFLOW_DATA);
    if (workflowData) {
      try {
        setAudienceParsedData(JSON.parse(workflowData));
      } catch (error) {
        logger.error(error);
      }
    }
    setDraftInitialized(true);
  }, []);

  useClearAudienceDraftOnNavigate(router);

  useEffect(() => {
    if (uploadedFile) {
      cohortForm.setValues(prev => ({
        ...prev,
        uploadedFileUrl: uploadedFile.url,
        originalFileName: uploadedFile.fileName,
      }));
    }
  }, [uploadedFile]);

  const navigateBack = () => {
    sessionStorageService.removeItem(SESSION_STORAGE_KEYS.AUDIENCE_WORKFLOW_DATA);
    onBack();
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const errors = await cohortForm.validateForm();
      cohortForm.setTouched({
        cohortName: true,
        sourceType: true,
        uploadedFileUrl: true,
        advertiserList: true as any,
        reactflowJson: true,
        segment1: true,
        segment2: true,
        operation: true,
      });
      if (Object.keys(errors).length > 0) return;
      const success = await onClickCreateSegmentHandler();
      if (success) {
        await deleteCohortMediaFiles(filesToRemove.current);
        filesToRemove.current = [];
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const onClickRemoveAudienceFileHandler = async (fileUrl: string) => {
    if (fileUrl) {
      filesToRemove.current.push(fileUrl);
      setUploadedFile(null);
      cohortForm.setValues(prev => ({
        ...prev,
        uploadedFileUrl: '',
        originalFileName: '',
      }));
    }
  };

  const onClickDownloadAudienceFileHandler = (fileUrl: string) => {
    if (fileUrl) {
      audienceService.triggerDownloadBySignedURL({ fileId: fileUrl });
    }
  };

  const onClickSetConditionsHandler = () => {
    if (cohortForm.errors.cohortName) {
      showAlert(`Please enter audience name to set your conditions.`, AlertVariant.WARNING);
    } else {
      sessionStorageService.setItem(SESSION_STORAGE_KEYS.AUDIENCE_WORKFLOW_DATA, JSON.stringify(cohortForm.values));
      const canvasUrl: UrlObject = {
        pathname: `${ROUTES.AUDIENCE.CANVAS}/${cohortId ?? 'new'}`,
      };

      if (!cohortId) {
        canvasUrl.query = { action: 'create' };
      }

      router.push(canvasUrl);
    }
  };

  return (
    <div className={styles.container}>
      <PageHeader
        breadcrumbs={breadcrumbs}
        sticky
        title={title}
        description={description}
        onBack={navigateBack}
        actions={
          <>
            <Button type="button" variant="secondary" onClick={navigateBack} data-testid="cancel-button">
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={!cohortForm.dirty || isSubmitting}
              data-testid="submit-button"
            >
              {cohortId ? 'Save Changes' : 'Create Audience'}
            </Button>
          </>
        }
      />

      <AudienceDetailsSection
        name={cohortForm.values.cohortName}
        description={cohortForm.values.description}
        nameError={fieldError('cohortName')}
        onNameChange={cohortForm.handleChange}
        onDescriptionChange={cohortForm.handleChange}
        nameFieldName="cohortName"
        descriptionFieldName="description"
      />

      <SectionCard icon={<DatabaseZapIcon />} label="Select a Source">
        <RadioGroup
          options={SOURCE_TYPE_OPTIONS}
          name="sourceType"
          label={{ label: 'Audience group source', required: true }}
          fullWidth
          variant="container"
          orientation="horizontal"
          disabled={!!cohortId}
          value={cohortForm.values.sourceType}
          onValueChange={value => {
            if (!cohortId) {
              cohortForm.setFieldValue('sourceType', value);
            }
          }}
          helperText={fieldError('sourceType')}
          validationState={fieldError('sourceType') ? 'error' : 'none'}
          data-testid="source-type-radio"
          className={styles.source_options}
        />

        {cohortForm.values.sourceType === AudienceType.CSV && (
          <CsvFileUpload
            label={{
              label: 'Upload File',
              description: 'Upload the user data file to include targeted users in this audience.',
            }}
            errorMessage={fieldError('uploadedFileUrl')}
            uploadedFileUrl={cohortForm.values.uploadedFileUrl}
            originalFileName={cohortForm.values.originalFileName}
            onFileUpload={(signedUrl, fileName) => {
              setUploadedFile({ url: signedUrl, fileName });
            }}
            onRemoveFile={onClickRemoveAudienceFileHandler}
            onPreviewFile={
              isValidAssetURL(cohortForm.values.uploadedFileUrl) ? onClickDownloadAudienceFileHandler : undefined
            }
            testId="onsite-csv-upload"
            metaContent={
              <>
                <Typography variant="label-small" color={carterColors['text-secondary']}>
                  File Size: {(fileMetaData?.fileSize || 0) / 1000} Kb
                </Typography>
                <Typography variant="label-small" color={carterColors['text-secondary']}>
                  Customer IDs Found: {fileMetaData?.rowCount}
                </Typography>
              </>
            }
          />
        )}

        {(cohortForm.values.sourceType === AudienceType.DYNAMIC ||
          cohortForm.values.sourceType === AudienceType.COMBINATION) && (
          <div className={styles.canvas}>
            <div className={styles.canvas_group}>
              {cohortForm.values.sourceType === AudienceType.DYNAMIC && (
                <>
                  <Typography variant="heading-medium" color={carterColors['text-primary']}>
                    Use Canvas to customize your Dataset
                  </Typography>
                  <div className={styles.conditions}>
                    <Button type="button" onClick={onClickSetConditionsHandler} data-testid="set-conditions-button">
                      {cohortId || cohortForm.values.reactflowJson ? 'Edit Conditions' : 'Set Conditions'}
                    </Button>
                    {!!fieldError('reactflowJson') && (
                      <Typography variant="label-small" color={carterColors['red-700']}>
                        {fieldError('reactflowJson')}
                      </Typography>
                    )}
                  </div>
                </>
              )}

              {cohortForm.values.sourceType === AudienceType.COMBINATION && (
                <div className={styles.combination_row}>
                  <Select
                    type="single"
                    name="segment1"
                    label={{ label: 'Audience 1', required: true }}
                    placeholder="Select audience"
                    data-testid="segment1-for-combination"
                    value={cohortForm.values.segment1}
                    onValueChange={value => cohortForm.setFieldValue('segment1', value)}
                    validationState={fieldError('segment1') ? 'error' : 'none'}
                    helperText={fieldError('segment1')}
                    list={toSelectList(segmentOptions.filter(option => option.value !== cohortForm.values.segment2))}
                  />
                  <Select
                    type="single"
                    name="operation"
                    label={{ label: 'Operation' }}
                    readOnly
                    placeholder="Select operation"
                    data-testid="operation-for-combination"
                    value={cohortForm.values.operation}
                    onValueChange={value => cohortForm.setFieldValue('operation', value)}
                    validationState={fieldError('operation') ? 'error' : 'none'}
                    helperText={fieldError('operation')}
                    list={toSelectList(OPERATIONS)}
                  />
                  <Select
                    type="single"
                    name="segment2"
                    label={{ label: 'Audience 2', required: true }}
                    placeholder="Select audience"
                    data-testid="segment2-for-combination"
                    value={cohortForm.values.segment2}
                    onValueChange={value => cohortForm.setFieldValue('segment2', value)}
                    validationState={fieldError('segment2') ? 'error' : 'none'}
                    helperText={fieldError('segment2')}
                    list={toSelectList(segmentOptions.filter(option => option.value !== cohortForm.values.segment1))}
                  />
                </div>
              )}
            </div>

            <div className={styles.divider} />

            <div className={styles.schedule_group}>
              <Typography variant="heading-medium" color={carterColors['brand-700']}>
                Sync Schedule
              </Typography>
              <Select
                type="single"
                name="scheduleHours"
                label={{ label: 'Runs Every', required: true }}
                readOnly
                data-testid="select-schedule-hours"
                value={String(cohortForm.values.scheduleHours)}
                onValueChange={value => cohortForm.setFieldValue('scheduleHours', Number(value))}
                helperText={`Interval starts at 00:00 ${DateTimeParser.tz(cohortForm.values.timezone as string).format(
                  'z',
                )} (${cohortForm.values.timezone?.replace(/_/g, ' ')})`}
                list={toSelectList(SCHEDULE_HOUR_OPTIONS)}
              />
            </div>
          </div>
        )}
      </SectionCard>

      <CohortAccessPermissionsSection
        variant="onsite"
        isOpenToAll={cohortForm.values.isOpenToAll}
        selectedAdvertisers={
          cohortForm.values.advertiserList?.map((item: any) => ({
            id: item.value,
            name: item.label,
          })) || []
        }
        advertiserError={cohortForm.errors.advertiserList as string}
        touched={!!cohortForm.touched.advertiserList}
        onAccessChange={newValue => {
          cohortForm.setValues(prevValues => ({
            ...prevValues,
            isOpenToAll: newValue,
            advertiserList: [],
          }));
        }}
        onAdvertiserSelect={newList => {
          cohortForm.setFieldValue(
            'advertiserList',
            newList.map(item => ({
              value: item.id,
              label: item.name,
            })),
          );
        }}
      />
    </div>
  );
};

export default OnsiteCohortForm;
