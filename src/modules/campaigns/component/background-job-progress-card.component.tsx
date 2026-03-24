import React from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import { Box, LinearProgress } from '@mui/material';
import { BackgroundJob, BackgroundJobStatusType } from 'types';
import { useRouter } from 'next/router';
import { toTitleCase } from '@/common/helpers';
import StorageService, { STORAGE_KEYS } from '@/services/storage/storage.service';
import ROUTES from '@/common/routes';
import { CloseIcon, DownloadIcon, FileIcon } from '@/lib/icons';
import useBulkCampaignImportHelper, { isBackgroundJobInProgress } from '../helpers/bulk-campaign-import.helper';
import styles from '../styles/bulk-campaign-import.module.scss';

const BackgroundJobProgressCardHelper = ({
  process = 'upload',
  jobData,
  clearExportJobData,
}: {
  process?: string;
  jobData: BackgroundJob;
  clearExportJobData?: () => void;
}) => {
  const router = useRouter();
  const backgroundColor = (() => {
    const statusEnum = jobData?.status;
    if (isBackgroundJobInProgress(jobData?.status)) return carterColors['light-blue'];
    if (statusEnum === BackgroundJobStatusType.Failed) return carterColors['red-500'];
    if (statusEnum === BackgroundJobStatusType.Completed) return carterColors['green-500'];
    return carterColors['grey-200'];
  })();

  const { getBEProgressIcon, handleDownloadReport } = useBulkCampaignImportHelper();

  const viewFile = (jobData: BackgroundJob) => {
    const storageService = new StorageService();
    const allKeys = storageService.getAllKeys();
    storageService.removeStorage('JOB_ID');
    allKeys.forEach(key => {
      if (key.startsWith(STORAGE_KEYS.JOB_ID_NOTIFIED)) {
        storageService.removeStorage(key);
      }
    });
    if (jobData.bulkRequestId) {
      router.push({
        pathname: `${ROUTES.CAMPAIGN.BULK_REQUEST}/${jobData.bulkRequestId}`,
      });
    }
  };

  return (
    <div className={styles.uploading_wrapper}>
      <div
        className={`${styles.uploading_container} ${styles.uploaded_file}`}
        onClick={() => process !== 'export' && viewFile(jobData)}
      >
        <div className={styles.file_icon}>
          <FileIcon size={50} />
        </div>
        <div className={styles.uploading_wrap}>
          <div className={styles.uploading_row}>
            <div className={styles.uploading_text_wrap}>
              <Typography variant="caption-semibold" color={carterColors['text-900']}>
                {jobData?.jobName}
              </Typography>
              <Typography variant="caption-semibold" color={carterColors['text-900']}>
                {isBackgroundJobInProgress(jobData?.status ?? '')
                  ? process === 'export'
                    ? 'Processing to export ...'
                    : 'Uploading ...'
                  : toTitleCase(jobData?.status)}
              </Typography>
            </div>
          </div>
          <Box sx={{ width: '100%' }}>
            <LinearProgress
              variant={isBackgroundJobInProgress(jobData?.status ?? '') ? 'indeterminate' : 'determinate'}
              sx={{
                '& .MuiLinearProgress-bar': {
                  backgroundColor: backgroundColor,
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
      <div className={styles.uploading_action}>
        {process === 'export' ? (
          <>
            {jobData.status === BackgroundJobStatusType.Completed && (
              <DownloadIcon
                className={styles.downloadIcon}
                onClick={() => handleDownloadReport(jobData?.reportId ?? '')}
              />
            )}
            <CloseIcon className={styles.downloadIcon} onClick={clearExportJobData} />
          </>
        ) : (
          getBEProgressIcon(jobData as BackgroundJob)
        )}
      </div>
    </div>
  );
};

export default BackgroundJobProgressCardHelper;
