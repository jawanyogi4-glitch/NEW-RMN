import React from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import { BackgroundJobStatusType } from 'types';
import { Box, LinearProgress } from '@/lib/material-ui';
import { HardDriveUploadIcon, FileIcon } from '@/lib/icons';
import { toTitleCase } from '@/common/helpers';
import { FileUploadStatus, formatTimeRemaining } from '@/common/upload-helper';
import TargetingFormHelperCard from '@/modules/campaign-forms/common/targeting-form-helper-card/targeting-form-helper-card.component';
import styles from '../styles/bulk-campaign-import.module.scss';
import useBulkCampaignImportHelper, {
  ALLOWED_FILE_TYPES,
  isBackgroundJobInProgress,
  getBulkUploadCompletedContent,
  getBulkUploadContent,
  getBulkUploadProgressContent,
} from '../helpers/bulk-campaign-import.helper';
import type { BulkDrawerMode } from '../helpers/bulk-campaign-import.helper';

const BulkCampaignImportDrawerComponent = ({
  mode = 'import',
  status,
  enableFileImportSection,
  setEnableFileImportSection,
  onJobIdStore,
}: {
  mode?: BulkDrawerMode;
  status?: BackgroundJobStatusType;
  enableFileImportSection: boolean;
  setEnableFileImportSection: (value: boolean) => void;
  onJobIdStore?: () => void;
}) => {
  const { fileUploads, dragActive, isUploadInProgress, handleDrag, handleDrop, handleFileSelect, getProgressIcon } =
    useBulkCampaignImportHelper({
      setEnableFileImportSection,
      mode,
      onJobIdStore,
    });
  const infoArr =
    fileUploads.length > 0 || isBackgroundJobInProgress(status)
      ? getBulkUploadProgressContent()
      : status === BackgroundJobStatusType.Completed
      ? getBulkUploadCompletedContent()
      : getBulkUploadContent(mode);

  return (
    <div className={styles.container}>
      <div className={styles.body_container}>
        {enableFileImportSection && (
          <label
            htmlFor="file-upload"
            className={styles.upload_box}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            style={{
              background: dragActive ? 'action.hover' : 'background.paper',
            }}
          >
            <input
              className={styles.hidden_input}
              type="file"
              id="file-upload"
              disabled={isUploadInProgress}
              accept={ALLOWED_FILE_TYPES.join(',')}
              onChange={handleFileSelect}
            />
            <Box>
              <HardDriveUploadIcon />
            </Box>
            <Typography variant="body-large-medium" color={carterColors['text-900']} textAlign="center">
              Click or drag file to this area to upload
            </Typography>
            <Typography
              variant="caption-regular"
              color={carterColors['text-500']}
              textAlign="center"
              verticalPadding="4px"
            >
              Supports .xlsx format only
            </Typography>
          </label>
        )}

        {fileUploads.length > 0 && (
          <div className={styles.uploaded_section}>
            <Typography variant="caption-semibold" color={carterColors['text-800']}>
              Uploading
            </Typography>
            {fileUploads.map((upload, index) => (
              <div key={index} className={styles.uploading_container}>
                <div className={styles.file_icon}>
                  <FileIcon size={80} />
                  <span className={styles.file_label}>{upload.file.name.split('.').pop()}</span>
                </div>

                <div className={styles.uploading_wrap}>
                  <div className={styles.uploading_row}>
                    <div className={styles.uploading_text_wrap}>
                      <Typography variant="caption-semibold" color={carterColors['text-900']}>
                        {upload.file.name}
                      </Typography>
                      <Typography variant="caption-semibold" color={carterColors['text-900']}>
                        {upload.status === FileUploadStatus.UPLOADING ? 'Uploading ...' : toTitleCase(upload.status)}
                      </Typography>
                      <Typography variant="caption-regular" color={carterColors['text-700']}>
                        {upload.progress}%{' '}
                        <span
                          className={styles.dot}
                          data-indicator={formatTimeRemaining(upload.timeRemaining ?? 0).length > 0}
                        />{' '}
                        {formatTimeRemaining(upload.timeRemaining ?? 0)}
                      </Typography>
                    </div>
                    <div className={styles.uploading_action}>{getProgressIcon(upload)}</div>
                  </div>
                  <Box sx={{ width: '100%' }}>
                    <LinearProgress
                      variant="determinate"
                      value={upload.progress}
                      sx={{
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: carterColors['light-blue'],
                          borderRadius: '9999px',
                        },
                        bgcolor: carterColors['grey-200'],
                        height: '8px',
                        borderRadius: '9999px',
                      }}
                    />
                  </Box>
                </div>
              </div>
            ))}
          </div>
        )}
        {infoArr.length > 0 && <TargetingFormHelperCard className={styles.msgBox} content={infoArr} mode={mode} />}
      </div>
    </div>
  );
};

export default BulkCampaignImportDrawerComponent;
