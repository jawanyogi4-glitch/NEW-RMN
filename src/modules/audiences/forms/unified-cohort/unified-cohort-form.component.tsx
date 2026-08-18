import React, { useMemo, useRef, useState } from 'react';
import { Button, PageHeader, type PageHeaderBreadcrumb } from 'carter-dsl';
import AudienceService from '@/services/audience/audience.service';
import { AudienceDetailsSection } from '@/modules/audiences/forms/shared/audience-details-section/audience-details-section.component';
import { CohortAccessPermissionsSection } from '@/modules/audiences/forms/shared/cohort-access-permissions-section/cohort-access-permissions-section.component';
import { deleteCohortMediaFiles } from '@/modules/audiences/forms/shared/csv-file-upload/csv-file-upload.helper';
import { useUnifiedCohortFormHelper } from './helper/unified-cohort-form.helper';
import { ChannelsSection } from './components/channels-section/channels-section.component';
import { FileUploadSection } from './components/file-upload-section/file-upload-section.component';
import styles from './unified-cohort-form.module.scss';

interface UnifiedCohortFormProps {
  cohortId?: string;
  title: string;
  description: string;
  breadcrumbs: PageHeaderBreadcrumb[];
  onBack: () => void;
}

const UnifiedCohortForm: React.FC<UnifiedCohortFormProps> = ({ cohortId, title, description, breadcrumbs, onBack }) => {
  const audienceService = useMemo(() => new AudienceService(), []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const filesToRemove = useRef<string[]>([]);

  const { offsiteCohortForm, handleChannelToggle, onClickCreateOffsiteCohortHandler } = useUnifiedCohortFormHelper({
    cohortId,
    navigateBack: onBack,
  });

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const errors = await offsiteCohortForm.validateForm();
      offsiteCohortForm.setTouched({ name: true, channels: true, uploadedFileUrl: true, advertiserList: [] });
      if (Object.keys(errors).length > 0) return;
      const success = await onClickCreateOffsiteCohortHandler();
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
      offsiteCohortForm.setValues(prev => ({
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

  const { errors, touched } = offsiteCohortForm;

  return (
    <div className={styles.container}>
      <PageHeader
        breadcrumbs={breadcrumbs}
        sticky
        title={title}
        description={description}
        onBack={onBack}
        actions={
          <>
            <Button type="button" variant="secondary" onClick={onBack} data-testid="cancel-button">
              Cancel
            </Button>
            <Button type="button" onClick={handleSubmit} disabled={isSubmitting} data-testid="submit-button">
              {cohortId ? 'Save Changes' : 'Create Audience'}
            </Button>
          </>
        }
      />

      <AudienceDetailsSection
        name={offsiteCohortForm.values.name}
        description={offsiteCohortForm.values.description as string}
        nameError={touched.name ? (errors.name as string) : undefined}
        onNameChange={offsiteCohortForm.handleChange}
        onDescriptionChange={offsiteCohortForm.handleChange}
        nameFieldName="name"
        descriptionFieldName="description"
      />

      <ChannelsSection
        selectedChannels={offsiteCohortForm.values.channels}
        onChannelToggle={handleChannelToggle}
        channelsError={touched.channels ? (errors.channels as string) : undefined}
      />

      <FileUploadSection
        uploadedFileUrl={offsiteCohortForm.values.uploadedFileUrl}
        originalFileName={offsiteCohortForm.values.originalFileName}
        identityType={offsiteCohortForm.values.identityType}
        onFileUpload={(signedUrl, fileName) => {
          offsiteCohortForm.setValues(prev => ({
            ...prev,
            uploadedFileUrl: signedUrl,
            originalFileName: fileName,
          }));
        }}
        onRemoveFile={onClickRemoveAudienceFileHandler}
        onDownloadFile={onClickDownloadAudienceFileHandler}
        onIdentityTypeChange={(value: string) => {
          offsiteCohortForm.setFieldValue('identityType', value);
        }}
        fileError={touched.uploadedFileUrl ? (errors.uploadedFileUrl as string) : undefined}
      />

      <CohortAccessPermissionsSection
        variant="unified"
        isOpenToAll={offsiteCohortForm.values.isOpenToAll}
        selectedAdvertisers={offsiteCohortForm.values.advertiserList}
        advertiserError={errors.advertiserList as string}
        touched={!!touched.advertiserList}
        onAccessChange={newValue => {
          offsiteCohortForm.setValues(prevValues => ({
            ...prevValues,
            isOpenToAll: newValue,
            advertiserList: [],
          }));
        }}
        onAdvertiserSelect={newList => {
          offsiteCohortForm.setFieldValue('advertiserList', newList);
        }}
      />
    </div>
  );
};

export default UnifiedCohortForm;
