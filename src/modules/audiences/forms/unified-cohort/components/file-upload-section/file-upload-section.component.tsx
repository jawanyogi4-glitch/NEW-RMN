import React from 'react';
import { Radio, SectionCard } from 'carter-dsl';
import { DatabaseIcon } from '@/lib/icons';
import { EnumIdentityType } from '@/common/constants';
import { isValidAssetURL } from '@/common/helpers';
import FormField from '@/components/form-field/form-field.component';
import { CsvFileUpload } from '@/modules/audiences/forms/shared/csv-file-upload/csv-file-upload.component';
import styles from './file-upload-section.module.scss';

interface FileUploadSectionProps {
  uploadedFileUrl?: string;
  originalFileName?: string;
  identityType: string;
  onFileUpload: (signedUrl: string, fileName: string) => void;
  onRemoveFile: (fileUrl: string) => void;
  onDownloadFile: (fileUrl: string) => void;
  onIdentityTypeChange: (value: string) => void;
  fileError?: string;
}

const IDENTITY_TYPE_OPTIONS = [
  { label: 'User IDs', value: EnumIdentityType.USER_ID },
  { label: 'Buyer UIDs', value: EnumIdentityType.BUYER_UID },
  { label: 'Email', value: EnumIdentityType.EMAIL },
  { label: 'Phone number', value: EnumIdentityType.PHONE_NUMBER },
  { label: 'Liveramp', value: EnumIdentityType.LIVERAMP },
  { label: 'Device ID', value: EnumIdentityType.DEVICE_ID },
  { label: 'Carter ID', value: EnumIdentityType.CARTER_ID },
];

export const FileUploadSection: React.FC<FileUploadSectionProps> = ({
  uploadedFileUrl,
  originalFileName,
  identityType,
  onFileUpload,
  onRemoveFile,
  onDownloadFile,
  onIdentityTypeChange,
  fileError,
}) => {
  return (
    <SectionCard icon={<DatabaseIcon />} label="Select a Source">
      <CsvFileUpload
        label={{ label: 'Upload file', description: 'Supports .csv' }}
        errorMessage={fileError}
        uploadedFileUrl={uploadedFileUrl}
        originalFileName={originalFileName}
        onFileUpload={onFileUpload}
        onRemoveFile={onRemoveFile}
        onPreviewFile={isValidAssetURL(uploadedFileUrl) ? onDownloadFile : undefined}
        testId="unified-csv-upload"
      />

      <FormField title="Data Type" required className={styles.data_type}>
        <div className={styles.data_type_options} data-testid="offsite-data-type-radio">
          {IDENTITY_TYPE_OPTIONS.map(option => (
            <Radio
              key={option.value}
              name="identityType"
              variant="container"
              label={option.label}
              className={styles.data_type_option}
              checked={identityType === option.value}
              onCheckedChange={() => onIdentityTypeChange(option.value)}
            />
          ))}
        </div>
      </FormField>
    </SectionCard>
  );
};
