import { useMemo, useState } from 'react';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { Popover } from '@mui/material';
import { BackgroundJob, BackgroundJobStatusType } from 'types';
import useSWR from 'swr';
import { HardDriveUploadIcon } from '@/lib/icons';
import BulkCampaignImportDrawerComponent from '@/modules/campaigns/component/bulk-campaign-import-drawer.component';
import {
  isJobCompleted,
  isBackgroundJobInProgress,
  uploadStatusMsg,
} from '@/modules/campaigns/helpers/bulk-campaign-import.helper';
import StorageService, { STORAGE_KEYS } from '@/services/storage/storage.service';
import BulkCampaignService from '@/services/bulk/bulk-campaign/bulk-campaign.service';
import LoadingDots from '@/components/loading-dots/loading-dots.component';
import BackgroundJobProgressCardHelper from '@/modules/campaigns/component/background-job-progress-card.component';
import { BulkRequestModeEnum } from '@/modules/bulk-request-details/helpers/bulk-request.helper';
import styles from './bulk-reupload-card.module.scss';

type BulkReuploadProps = {
  operationType?: string | null;
};

const BulkReupload = ({ operationType }: BulkReuploadProps) => {
  const [optionAnchorEl, setOptionAnchorEl] = useState<null | HTMLElement>(null);
  const [enableFileImportSection, setEnableFileImportSection] = useState<boolean>(true);
  const storageService = useMemo(() => new StorageService(), []);
  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);
  const [jobId, setJobId] = useState<string>(storageService.getStorage('JOB_ID' as keyof typeof STORAGE_KEYS));
  const [jobData, setJobData] = useState<BackgroundJob>();
  useSWR(
    { key: 'background-job', jobId },
    payload => {
      return payload.jobId
        ? bulkCampaignService.backgroundJobById({ jobId: payload.jobId?.toString() ?? '' }, { silent: true })
        : undefined;
    },
    {
      onSuccess: response => {
        if (response) {
          const job = response.backgroundJobById as BackgroundJob;
          setJobData(job);

          const status = job?.status;
          const isTerminalStatus = [
            BackgroundJobStatusType.Completed,
            BackgroundJobStatusType.Failed,
            BackgroundJobStatusType.Error,
            BackgroundJobStatusType.Cancelled,
          ].includes(status);

          if (isTerminalStatus && jobId) {
            const notificationKey = STORAGE_KEYS.JOB_ID_NOTIFIED + jobId;
            const hasNotified = storageService.getStorage(notificationKey);

            if (!hasNotified) {
              uploadStatusMsg(status);
              storageService.setStorage(notificationKey, 'true');
            }
          }
          if (isJobCompleted(response?.backgroundJobById?.status)) {
            setEnableFileImportSection(true);
          }
        }
      },
      refreshInterval: latestData => {
        const status = latestData?.backgroundJobById?.status;
        return status === BackgroundJobStatusType.Completed ? 0 : 5000;
      },
    },
  );

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Bulk Re-upload
        </Typography>
      </div>
      <Button
        label="Bulk Campaign"
        size="small"
        icon={isBackgroundJobInProgress(jobData?.status) && <LoadingDots text="" className={styles.animate_fade} />}
        iconPosition="right"
        variant="secondary"
        onClick={e => setOptionAnchorEl(e.currentTarget)}
        data-testid="creative-new-template-button"
      />
      <Typography variant="caption-medium" color={carterColors['text-900']}>
        <b>Notes Override:</b> New .xlsx file will override the existing file
      </Typography>
      <Popover
        anchorEl={optionAnchorEl}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        open={Boolean(optionAnchorEl)}
        onClose={() => setOptionAnchorEl(null)}
      >
        <div className={styles.popup_heading_container}>
          <HardDriveUploadIcon className={styles.upload_icon} size={35} />
          <div className={styles.heading_text_wrapper}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              Re-Upload
            </Typography>
            <Typography variant="caption-regular" color={carterColors['text-700']}>
              Upload updated XLSX with error checks.
            </Typography>
          </div>
        </div>
        {jobId && <BackgroundJobProgressCardHelper jobData={jobData as BackgroundJob} />}

        <BulkCampaignImportDrawerComponent
          mode={operationType === BulkRequestModeEnum.Update || operationType === 'update' ? 'update' : 'import'}
          status={jobData?.status}
          enableFileImportSection={enableFileImportSection}
          setEnableFileImportSection={setEnableFileImportSection}
          onJobIdStore={() => {
            const newJobId = storageService.getStorage('JOB_ID' as keyof typeof STORAGE_KEYS);
            setJobId(newJobId);
          }}
        />
      </Popover>
    </div>
  );
};

export default BulkReupload;
