import React from 'react';
import { FileUploadDropzone, showSnackbar, type FileUploadDropzoneLabel } from 'carter-dsl';
import { uploadCohortCsvFile, type CohortCsvValidationError } from './csv-file-upload.helper';
import styles from './csv-file-upload.module.scss';

const isValidationError = (error: unknown): error is CohortCsvValidationError =>
  !!error && typeof error === 'object' && 'title' in error && 'message' in error;

interface CsvFileUploadProps {
  uploadedFileUrl?: string;
  originalFileName?: string;
  label?: FileUploadDropzoneLabel;
  errorMessage?: string;
  onFileUpload: (signedUrl: string, fileName: string) => void;
  onRemoveFile: (fileUrl: string) => void;
  /** Wired to the drop zone preview action; used to download the CSV. */
  onPreviewFile?: (fileUrl: string) => void;
  /** Rendered under the file, e.g. file size and matched customer IDs. */
  metaContent?: React.ReactNode;
  testId?: string;
}

export const CsvFileUpload: React.FC<CsvFileUploadProps> = ({
  uploadedFileUrl,
  originalFileName,
  label,
  errorMessage,
  onFileUpload,
  onRemoveFile,
  onPreviewFile,
  metaContent,
  testId = 'csv-file-upload',
}) => {
  const fileName = originalFileName?.trim() || 'File';

  const handleFileSelect = async (file: File) => {
    try {
      const uploadedFile = await uploadCohortCsvFile(file);
      onFileUpload(uploadedFile.signedUrl, uploadedFile.fileName);
    } catch (error) {
      showSnackbar({
        message: isValidationError(error) ? error.message : (error as Error)?.message || 'Failed to upload file',
        type: 'error',
      });
    }
  };

  return (
    <div className={styles.file_upload} data-testid={testId}>
      <FileUploadDropzone
        accept=".csv"
        multiple={false}
        label={label}
        errorMessage={errorMessage}
        files={uploadedFileUrl ? [{ id: uploadedFileUrl, name: fileName, url: uploadedFileUrl, type: 'csv' }] : []}
        onFileSelect={files => {
          const [file] = files;
          if (file) {
            handleFileSelect(file);
          }
        }}
        onRemoveFile={() => onRemoveFile(uploadedFileUrl as string)}
        onPreview={onPreviewFile && uploadedFileUrl ? () => onPreviewFile(uploadedFileUrl) : undefined}
      />

      {!!uploadedFileUrl && !!metaContent && <div className={styles.file_meta}>{metaContent}</div>}
    </div>
  );
};
