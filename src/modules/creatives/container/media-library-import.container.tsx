import React, { useState } from 'react';
import { CarterSelect, Tooltip, Typography, carterColors } from 'shyftlabs-dsl';
import { Box, LinearProgress } from '@/lib/material-ui';
import { CloseIcon, HardDriveUploadIcon, FileIcon, ImagePlus } from '@/lib/icons';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import { toTitleCase } from '@/common/helpers';
import { FileUploadStatus, formatTimeRemaining } from '@/common/upload-helper';
import styles from '../styles/media-library-import.module.scss';
import useMediaLibraryImportHelper from '../helper/media-library-import.helper';

const MediaLibraryImportDrawerContainer = (props: {
  handleImportComplete: () => void;
  handleImportClose: () => void;
}) => {
  const { isLoading, advertiserList, handleScroll, handleSearch, totalCount } = useAdvertiserForDropdown();
  const { handleImportComplete, handleImportClose } = props;

  const [advertiserId, setAdvertiserId] = useState('');
  const ALLOWED_FILE_TYPES = ['image/*', '.mov', '.mp4'];

  const handleUploadComplete = () => {
    setAdvertiserId('');
    handleImportComplete();
  };

  const { fileUploads, dragActive, isUploadInProgress, handleDrag, handleDrop, handleFileSelect, getProgressIcon } =
    useMediaLibraryImportHelper({
      advertiserId,
      allowedFileTypes: ALLOWED_FILE_TYPES,
      handleUploadComplete,
    });

  return (
    <div>
      <div className={styles.heading_container}>
        <ImagePlus className={styles.image_icon} size={35} />
        <div className={styles.heading_text_wrapper}>
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            Import Creative Assets
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-700']}>
            Imported Assets gets a unique link for your campaign's CSV.
          </Typography>
        </div>
        <CloseIcon className={styles.close_icon} size={30} onClick={() => handleImportClose()} />
      </div>
      <div className={styles.body_container}>
        <div className={styles.step_one}>
          <Typography variant="body-semibold" color={carterColors['text-900']} verticalPadding="10px">
            Step 1: Select Brand
          </Typography>
          <CarterSelect
            value={advertiserId}
            isLoading={isLoading}
            options={advertiserList}
            disabled={isUploadInProgress}
            width="100%"
            onLoadMore={handleScroll}
            onSearch={(text: string) => {
              handleSearch(text);
              setAdvertiserId('');
            }}
            onChange={({ target }) => setAdvertiserId(target.value)}
            hasMore={totalCount > advertiserList.length}
            placeholder="Search and select Brands"
            trimLabelLength={90}
            maxLength="256"
          />
        </div>
        <div className={styles.step_two}>
          <Typography variant="body-semibold" color={carterColors['text-900']} verticalPadding="5px">
            Step 2: Upload Assets
          </Typography>
          <Tooltip title={!advertiserId ? 'Please select Brand before proceeding with media selection' : undefined}>
            <label
              htmlFor="file-upload"
              data-testid="media-library-import-upload-box"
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
                data-testid="media-library-import-upload-input"
                className={styles.hidden_input}
                type="file"
                id="file-upload"
                multiple
                disabled={!advertiserId || isUploadInProgress}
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
                Supports all images, .mov, .mp4 formats
              </Typography>
            </label>
          </Tooltip>
        </div>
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
      </div>
    </div>
  );
};

export default MediaLibraryImportDrawerContainer;
