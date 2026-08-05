import type { UrlObject } from 'url';
import React, { useImperativeHandle, forwardRef, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { Button, CarterSelect, Typography, CarterRadioGroup, carterColors } from 'shyftlabs-dsl';
import { BookUser, FileIcon, DownloadIcon, InfoIcon, CloseIcon, UploadIcon } from '@/lib/icons/index';
import { getSegmentNames } from '@/services/audience/audience-data-weaver.service';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { isValidAssetURL } from '@/common/helpers';
import { OPERATIONS, PROJECT_SCHEDULE_HOURS } from '@/common/constants';
import { Grid } from '@/lib/material-ui';
import Field from '@/components/field/field.component';
import { AudienceType, SegmentBase } from '@/models';
import DateTimeParser from '@/lib/date-time-parser';
import ROUTES from '@/common/routes';
import SessionStorageService, { SESSION_STORAGE_KEYS } from '@/services/storage/session-storage.service';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { useOnsiteCohort } from '@/modules/audiences/hooks/useOnsiteCohort';
import { useFileUpload } from '@/modules/audiences/hooks/useFileUpload';
import { useAdvertiserSelectionForOnsite } from '@/modules/audiences/hooks/useAdvertiserSelectionForOnsite';
import AudienceService from '@/services/audience/audience.service';
import logger from '@/common/logger';
import { useClearAudienceDraftOnNavigate } from '@/modules/audiences/helper/audiences.helper';
import { AudienceDetailsSection, AccessPermissionsSection } from '../sections';
import styles from '../../../styles/cohort-form.module.scss';

interface OnsiteCohortFormProps {
  cohortId?: string;
}

const OnsiteCohortForm = forwardRef<any, OnsiteCohortFormProps>(({ cohortId }, ref) => {
  const router = useRouter();
  const { showAlert } = useAlert();
  const sessionStorageService = new SessionStorageService();
  const audienceService = useMemo(() => new AudienceService(), []);
  const [audienceParsedData, setAudienceParsedData] = useState<any>(null);
  const [draftInitialized, setDraftInitialized] = useState<boolean>(false);

  const [uploadedFile, setUploadedFile] = useState<{ url: string; fileName: string } | null>(null);

  const { cohortForm, fileMetaData, onClickCreateSegmentHandler } = useOnsiteCohort(
    cohortId,
    audienceParsedData,
    draftInitialized,
  );

  const { data: segmentNames } = useSWR<SegmentBase[] | undefined>('segmentNames', () => getSegmentNames());

  const { fileInputRef, handleFileSelect, removeFile, deleteFiles } = useFileUpload({
    onFileUpload: (signedUrl, fileName) => {
      setUploadedFile({ url: signedUrl, fileName });
    },
  });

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

  const {
    advertiserList,
    hasNextPage,
    isLoading,
    setLoadAdvertisersData,
    handleAdvertiserPagination,
    handleAdvertiserSearch,
  } = useAdvertiserSelectionForOnsite();

  // Update form when file is uploaded
  useEffect(() => {
    if (uploadedFile) {
      cohortForm.setValues(prev => ({
        ...prev,
        uploadedFileUrl: uploadedFile.url,
        originalFileName: uploadedFile.fileName,
      }));
    }
  }, [uploadedFile]);

  const onClickRemoveAudienceFileHandler = async (fileUrl: string) => {
    if (fileUrl) {
      removeFile(fileUrl);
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

  // Expose submit and clearFileData methods to parent
  useImperativeHandle(ref, () => ({
    submit: async () => {
      const success = await onClickCreateSegmentHandler();
      if (success) {
        await deleteFiles();
      }
    },
    clearFileData: () => {
      cohortForm.setValues(prev => ({
        ...prev,
        uploadedFileUrl: '',
        originalFileName: '',
      }));
    },
  }));

  const sourceTypeOptions = [
    {
      label: (
        <span>
          <p style={{ zIndex: '999' }}>
            Upload a <strong>CSV File</strong>
          </p>
        </span>
      ),
      value: AudienceType.CSV,
      mainClass:
        cohortForm.values.sourceType === AudienceType.CSV ? styles.main_class_active : styles.main_class_inactive,
    },
    {
      label: (
        <span>
          <p style={{ zIndex: '999' }}>
            Create a <strong>Dynamic Audience</strong> using a Canvas
          </p>
        </span>
      ),
      value: AudienceType.DYNAMIC,
      mainClass:
        cohortForm.values.sourceType === AudienceType.DYNAMIC ? styles.main_class_active : styles.main_class_inactive,
    },
    {
      label: (
        <span>
          <p style={{ zIndex: '999' }}>
            Use a <strong>combination</strong> of existing Audiences
          </p>
        </span>
      ),
      value: AudienceType.COMBINATION,
      mainClass:
        cohortForm.values.sourceType === AudienceType.COMBINATION
          ? styles.main_class_active
          : styles.main_class_inactive,
    },
  ];

  return (
    <>
      {/* Audience Details */}
      <AudienceDetailsSection
        name={cohortForm.values.cohortName}
        description={cohortForm.values.description}
        nameError={cohortForm.errors.cohortName as string}
        onNameChange={cohortForm.handleChange}
        onDescriptionChange={cohortForm.handleChange}
        nameFieldName="cohortName"
        descriptionFieldName="description"
      />

      {/* Source Selection */}
      <section className={styles.section}>
        <FormHeaderSnippet
          icon={<BookUser size={20} />}
          title="Select a Source"
          subTitle="Create an audience by using specific criteria to target the right audience for your Campaign"
          borderBottom
          noPadding={false}
        />
        <Grid container className={styles.type}>
          <Grid item xs>
            <Field label="Audience group source *" errorMessage={cohortForm.errors.sourceType}>
              <CarterRadioGroup
                disabled={!!cohortId}
                data-testid="source-type-radio"
                options={sourceTypeOptions as any}
                radioFirst
                value={cohortForm.values.sourceType}
                onValueChange={value => {
                  cohortForm.setValues(prevValues => ({
                    ...prevValues,
                    sourceType: value,
                  }));
                }}
                className={styles.radio_container}
              />
            </Field>
          </Grid>
        </Grid>

        {cohortForm.values.sourceType === AudienceType.CSV && (
          <>
            <div className={styles.input_container}>
              <Field
                label="Upload File* (.csv)"
                className={styles.fileUpload}
                errorMessage={cohortForm.errors.uploadedFileUrl}
                moreInfo="Upload the user data file to include targeted users in this audience."
              >
                {cohortForm.values.uploadedFileUrl ? (
                  <>
                    <div className={styles.name_input_container}>
                      <div className={styles.uploadedFileContainer}>
                        <div className={styles.uploadedFileName} data-testid="upload-file">
                          <FileIcon />
                          {cohortForm.values.originalFileName}
                        </div>
                        <div className={styles.fileActions}>
                          {isValidAssetURL(cohortForm.values.uploadedFileUrl) ? (
                            <DownloadIcon
                              className={styles.icon}
                              onClick={() => onClickDownloadAudienceFileHandler(cohortForm.values.uploadedFileUrl)}
                            />
                          ) : (
                            <span title="Invalid File URL">
                              <InfoIcon className={styles.icon} />
                            </span>
                          )}
                          <CloseIcon
                            onClick={() => onClickRemoveAudienceFileHandler(cohortForm.values.uploadedFileUrl)}
                            className={styles.removeFileButton}
                          />
                        </div>
                      </div>
                    </div>
                    <div className={styles.file_meta_container}>
                      <Typography variant="body-regular" color={carterColors['text-600']}>
                        File Size: {(fileMetaData?.fileSize || 0) / 1000} Kb
                      </Typography>
                      <Typography variant="body-regular" color={carterColors['text-600']}>
                        Customer IDs Found: {fileMetaData?.rowCount}
                      </Typography>
                    </div>
                  </>
                ) : (
                  <>
                    <Button
                      data-testid="file-upload-button"
                      label="Choose a file"
                      type="button"
                      variant="tertiary"
                      onClick={() => fileInputRef.current?.click?.()}
                      icon={<UploadIcon size={12} color={carterColors['text-700']} />}
                      className={styles.file_upload_button}
                      iconPosition="left"
                    />
                    <input
                      data-testid="file-upload-input"
                      type="file"
                      accept=".csv, .xlsx"
                      onChange={handleFileSelect}
                      className={styles.fileInput}
                      ref={fileInputRef}
                    />
                  </>
                )}
              </Field>
            </div>
          </>
        )}
        {(cohortForm.values.sourceType === AudienceType.DYNAMIC ||
          cohortForm.values.sourceType === AudienceType.COMBINATION ||
          (cohortForm.values.sourceType && cohortForm.values.sourceType !== AudienceType.CSV)) && (
          <div className={styles.canvas}>
            {cohortForm.values.sourceType === AudienceType.DYNAMIC && (
              <>
                <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                  Use Canvas to customize your Dataset
                </Typography>
                <Grid container direction="row" justifyContent="flex-start">
                  <Grid item>
                    <Field label="" errorMessage={cohortForm.errors.reactflowJson}>
                      <Button
                        className="custom-button-style"
                        onClick={onClickSetConditionsHandler}
                        type="button"
                        label={cohortId || cohortForm.values.reactflowJson ? 'Edit Conditions' : 'Set Conditions'}
                        variant="primary"
                        size="small"
                      />
                    </Field>
                  </Grid>
                </Grid>
              </>
            )}
            {/* Type - Combination */}
            {cohortForm.values.sourceType === AudienceType.COMBINATION && (
              <>
                <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                  Use Canvas to customize your Dataset
                </Typography>
                <Grid container spacing={3} className={styles.operations_container}>
                  <Grid item xs={4}>
                    <Field label="Audience 1" errorMessage={cohortForm.errors.segment1}>
                      <CarterSelect
                        placeholder="Select audience"
                        name="segment1"
                        data-testid="segment1-for-combination"
                        value={cohortForm.values.segment1}
                        onChange={e => {
                          cohortForm.setFieldValue('segment1', e.target.value);
                        }}
                        className="custom-select-input"
                        width="100%"
                        options={
                          segmentNames
                            ?.map((segment: SegmentBase) => ({
                              label: segment.name,
                              value: segment.id,
                              type: segment.type,
                            }))
                            .filter(
                              segment =>
                                segment.value !== cohortForm.values.segment2 && segment.type !== AudienceType.CSV,
                            )!
                        }
                      />
                    </Field>
                  </Grid>
                  <Grid item xs={4}>
                    <Field label="Operation" errorMessage={cohortForm.errors.operation}>
                      <CarterSelect
                        name="operation"
                        width="100%"
                        key="label"
                        data-testid="operation-for-combination"
                        value={cohortForm.values.operation}
                        onChange={e => {
                          cohortForm.setFieldValue('operation', e.target.value);
                        }}
                        options={OPERATIONS}
                        className="custom-select-input"
                      />
                    </Field>
                  </Grid>
                  <Grid item xs={4}>
                    <Field label="Audience 2" errorMessage={cohortForm.errors.segment2}>
                      <CarterSelect
                        placeholder="Select audience"
                        name="segment2"
                        data-testid="segment2-for-combination"
                        value={cohortForm.values.segment2}
                        width="100%"
                        onChange={e => {
                          cohortForm.setFieldValue('segment2', e.target.value);
                        }}
                        className="custom-select-input"
                        options={
                          segmentNames
                            ?.map((segment: SegmentBase) => ({
                              label: segment.name,
                              value: segment.id,
                              type: segment.type,
                            }))
                            .filter(
                              segment =>
                                segment.value !== cohortForm.values.segment1 && segment.type !== AudienceType.CSV,
                            )!
                        }
                      />
                    </Field>
                  </Grid>
                </Grid>
              </>
            )}
            {cohortForm.values.sourceType && cohortForm.values.sourceType !== AudienceType.CSV && (
              <>
                <p className={styles.title}>Sync Schedule</p>
                <Grid container spacing={3}>
                  <Grid item xs={6}>
                    <Field label="Runs Every *" errorMessage={cohortForm.errors.scheduleHours}>
                      <CarterSelect
                        name="scheduleHours"
                        width="50%"
                        data-testid="select-schedule-hours"
                        value={cohortForm.values.scheduleHours as any}
                        onChange={e => {
                          cohortForm.setFieldValue('scheduleHours', e.target.value);
                        }}
                        options={PROJECT_SCHEDULE_HOURS as any}
                        className="custom-select-input"
                      />
                    </Field>
                    <p className={styles.schedule_note}>{`Note: Interval starts at 00:00 ${DateTimeParser.tz(
                      cohortForm.values.timezone as string,
                    ).format('z')} (${cohortForm.values.timezone?.replace(/_/g, ' ')})`}</p>
                  </Grid>
                </Grid>
              </>
            )}
          </div>
        )}
      </section>

      {/* Access & Permissions */}
      <AccessPermissionsSection
        isOpenToAll={cohortForm.values.isOpenToAll}
        advertiserList={advertiserList.map(item => ({
          id: item.value,
          name: item.label,
          ...item,
        }))}
        selectedAdvertisers={
          cohortForm.values.advertiserList?.map((item: any) => ({
            id: item.value,
            name: item.label,
            ...item,
          })) || []
        }
        isLoading={isLoading}
        hasNextPage={hasNextPage}
        advertiserError={cohortForm.errors.advertiserList as string}
        touched={!!cohortForm.touched.advertiserList}
        onAccessChange={(newValue: boolean) => {
          cohortForm.setValues(prevValues => ({
            ...prevValues,
            isOpenToAll: newValue,
            advertiserList: [],
          }));
          if (newValue === false) {
            setLoadAdvertisersData(true);
          }
        }}
        onAdvertiserSelect={(newList: any[]) => {
          const transformedList = newList.map((item: any) => ({
            value: item.id,
            label: item.name,
          }));
          cohortForm.setFieldValue('advertiserList', transformedList);
        }}
        onScroll={handleAdvertiserPagination}
        onSearch={handleAdvertiserSearch}
        setLoadAdvertisersData={setLoadAdvertisersData}
      />
    </>
  );
});

OnsiteCohortForm.displayName = 'OnsiteCohortForm';

export default OnsiteCohortForm;
