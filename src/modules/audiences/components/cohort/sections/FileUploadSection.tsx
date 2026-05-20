import React from 'react';
import { carterColors, CarterRadioGroup, Typography } from 'shyftlabs-dsl';
import { FilesIcon } from 'lucide-react';
import { CloseIcon, DownloadIcon, FileIcon, InfoIcon, UploadIcon } from '@/lib/icons/index';
import Field from '@/components/field/field.component';
import { isValidAssetURL } from '@/common/helpers';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { EnumIdentityType } from '@/common/constants';
import styles from '../../../styles/cohort-form.module.scss';

interface FileUploadSectionProps {
  uploadedFileUrl?: string;
  originalFileName?: string;
  identityType: string;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  onDrop: (e: React.DragEvent<HTMLDivElement>) => void;
  onRemoveFile: (fileUrl: string) => void;
  onDownloadFile: (fileUrl: string) => void;
  onIdentityTypeChange: (value: string) => void;
  fileError?: string;
}

export const FileUploadSection: React.FC<FileUploadSectionProps> = ({
  uploadedFileUrl,
  originalFileName,
  identityType,
  fileInputRef,
  onFileSelect,
  onDragOver,
  onDrop,
  onRemoveFile,
  onDownloadFile,
  onIdentityTypeChange,
  fileError,
}) => {
  return (
    <section className={styles.section}>
      <FormHeaderSnippet
        icon={<FilesIcon size={20} />}
        title="Source"
        subTitle="Please upload a CSV file to create your offsite audience."
        borderBottom
        noPadding={false}
      />
      <div className={styles.source_container}>
        <Field label="File Selection" required>
          <CarterRadioGroup
            data-testid="offsite-source-radio"
            options={[
              {
                label: 'Upload a CSV File',
                value: 'CSV',
                mainClass: styles.main_class_active,
              },
            ]}
            radioFirst
            value="CSV"
            onValueChange={() => {}}
            className={styles.radio_container}
          />
        </Field>

        {/* File Upload Area */}
        <div className={styles.file_upload_area}>
          {uploadedFileUrl ? (
            <div className={styles.uploadedFileContainer}>
              <div className={styles.uploadedFileName} data-testid="upload-file">
                <FileIcon />
                {originalFileName}
              </div>
              <div className={styles.fileActions}>
                {isValidAssetURL(uploadedFileUrl) ? (
                  <DownloadIcon className={styles.icon} onClick={() => onDownloadFile(uploadedFileUrl!)} />
                ) : (
                  <span title="Invalid File URL">
                    <InfoIcon className={styles.icon} />
                  </span>
                )}
                <CloseIcon onClick={() => onRemoveFile(uploadedFileUrl!)} className={styles.removeFileButton} />
              </div>
            </div>
          ) : (
            <div
              className={styles.drag_drop_area}
              onDragOver={onDragOver}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click?.()}
            >
              <UploadIcon size={24} color={carterColors['text-600']} />
              <Typography variant="body-regular" color={carterColors['text-600']}>
                <span style={{ color: carterColors['blue-700'], cursor: 'pointer' }}>Click</span> or drag file to this
                area to upload
              </Typography>
              <Typography variant="caption-regular" color={carterColors['text-500']}>
                Supports .csv format only
              </Typography>
              <input
                data-testid="file-upload-input-offsite"
                type="file"
                accept=".csv"
                onChange={onFileSelect}
                className={styles.fileInput}
                ref={fileInputRef}
              />
            </div>
          )}
        </div>
        {fileError && (
          <Typography color={carterColors['red-700']} verticalPadding="8px 0px">
            {fileError}
          </Typography>
        )}
      </div>
      <div className={styles.source_container}>
        <Field label="Data Type" required>
          <CarterRadioGroup
            data-testid="offsite-data-type-radio"
            options={[
              {
                label: 'User IDs',
                value: EnumIdentityType.USER_ID,
                mainClass: styles.main_class_active,
              },
              {
                label: 'Buyer UIDs',
                value: EnumIdentityType.BUYER_UID,
                mainClass: styles.main_class_active,
              },
              {
                label: 'Email',
                value: EnumIdentityType.EMAIL,
                mainClass: styles.main_class_active,
              },
              {
                label: 'Phone number',
                value: EnumIdentityType.PHONE_NUMBER,
                mainClass: styles.main_class_active,
              },
              {
                label: 'Liveramp',
                value: EnumIdentityType.LIVERAMP,
                mainClass: styles.main_class_active,
              },
              {
                label: 'Device ID',
                value: EnumIdentityType.DEVICE_ID,
                mainClass: styles.main_class_active,
              },
              {
                label: 'Carter ID',
                value: EnumIdentityType.CARTER_ID,
                mainClass: styles.main_class_active,
              },
            ]}
            radioFirst
            value={identityType}
            onValueChange={onIdentityTypeChange}
            className={styles.radio_container}
          />
        </Field>
      </div>
    </section>
  );
};
