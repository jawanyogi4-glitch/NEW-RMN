import React, { useImperativeHandle, forwardRef, useMemo } from 'react';
import { useOffsiteCohort } from '@/modules/audiences/hooks/useOffsiteCohort';
import { useFileUpload } from '@/modules/audiences/hooks/useFileUpload';
import AudienceService from '@/services/audience/audience.service';
import { useAdvertiserSelectionForOffsite } from '@/modules/audiences/hooks/useAdvertiserSelectionForOffsite';
import { AudienceDetailsSection, ChannelsSection, FileUploadSection, AccessPermissionsSection } from '../sections';

interface OffsiteCohortFormProps {
  cohortId?: string;
}

const OffsiteCohortForm = forwardRef<any, OffsiteCohortFormProps>(({ cohortId }, ref) => {
  const audienceService = useMemo(() => new AudienceService(), []);

  const {
    advertiserList,
    hasNextPage,
    isLoading,
    setLoadAdvertisersData,
    handleAdvertiserPagination,
    handleAdvertiserSearch,
  } = useAdvertiserSelectionForOffsite();

  const { offsiteCohortForm, channels, onClickCreateOffsiteCohortHandler } = useOffsiteCohort({
    cohortId,
    setLoadAdvertisersData,
  });

  const { fileInputRef, handleFileSelect, handleDragOver, handleDrop, removeFile, deleteFiles } = useFileUpload({
    onFileUpload: (signedUrl, fileName) => {
      offsiteCohortForm.setValues(prev => ({
        ...prev,
        uploadedFileUrl: signedUrl,
        originalFileName: fileName,
      }));
    },
  });

  const onClickRemoveAudienceFileHandler = async (fileUrl: string) => {
    if (fileUrl) {
      removeFile(fileUrl);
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

  useImperativeHandle(ref, () => ({
    submit: async () => {
      const errors = await offsiteCohortForm.validateForm();
      offsiteCohortForm.setTouched({ name: true, channels: true, uploadedFileUrl: true, advertiserList: [] });
      if (Object.keys(errors).length > 0) return;
      const success = await onClickCreateOffsiteCohortHandler();
      if (success) {
        await deleteFiles();
      }
    },
    clearFileData: () => {
      offsiteCohortForm.setValues(prev => ({
        ...prev,
        uploadedFileUrl: '',
        originalFileName: '',
      }));
    },
  }));

  const { errors, touched } = offsiteCohortForm;

  return (
    <>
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
        isLoading={channels.isLoading}
        channels={channels.list}
        selectedChannels={offsiteCohortForm.values.channels}
        onChannelToggle={channels.handleChannelToggle}
        channelsError={touched.channels ? (errors.channels as string) : undefined}
      />

      <FileUploadSection
        uploadedFileUrl={offsiteCohortForm.values.uploadedFileUrl}
        originalFileName={offsiteCohortForm.values.originalFileName}
        identityType={offsiteCohortForm.values.identityType}
        fileInputRef={fileInputRef}
        onFileSelect={handleFileSelect}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onRemoveFile={onClickRemoveAudienceFileHandler}
        onDownloadFile={onClickDownloadAudienceFileHandler}
        onIdentityTypeChange={(value: string) => {
          offsiteCohortForm.setFieldValue('identityType', value);
        }}
        fileError={touched.uploadedFileUrl ? (errors.uploadedFileUrl as string) : undefined}
      />

      <AccessPermissionsSection
        isOpenToAll={offsiteCohortForm.values.isOpenToAll}
        advertiserList={advertiserList}
        selectedAdvertisers={offsiteCohortForm.values.advertiserList}
        isLoading={isLoading}
        hasNextPage={hasNextPage}
        advertiserError={errors.advertiserList as string}
        touched={!!touched.advertiserList}
        onAccessChange={(newValue: boolean) => {
          offsiteCohortForm.setValues(prevValues => ({
            ...prevValues,
            isOpenToAll: newValue,
            advertiserList: [],
          }));
          if (newValue === false) {
            setLoadAdvertisersData(true);
          }
        }}
        onAdvertiserSelect={newList => {
          offsiteCohortForm.setFieldValue('advertiserList', newList);
        }}
        onScroll={handleAdvertiserPagination}
        onSearch={handleAdvertiserSearch}
        setLoadAdvertisersData={setLoadAdvertisersData}
      />
    </>
  );
});

OffsiteCohortForm.displayName = 'OffsiteCohortForm';

export default OffsiteCohortForm;
