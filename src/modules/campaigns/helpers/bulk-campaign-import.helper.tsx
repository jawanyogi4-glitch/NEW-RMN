import { useMemo, useState } from 'react';
import { mutate } from 'swr';
import { BackgroundJob, BackgroundJobStatusType, Maybe } from 'types';
import BulkCampaignService from '@/services/bulk/bulk-campaign/bulk-campaign.service';
import { showAlert, showLoader } from '@/redux/actions';
import { FileUpload, FileUploadStatus } from '@/common/upload-helper';
import { CheckCircle2Icon, CircleAlert, CloseIcon, Rotate } from '@/lib/icons';
import { maxAllowedFileSize, toTitleCase, triggerDownloadByURL } from '@/common/helpers';
import StorageService, { STORAGE_KEYS } from '@/services/storage/storage.service';
import logger from '@/common/logger';
import ReportService from '@/services/reports/reports.service';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import styles from '../styles/bulk-campaign-import.module.scss';

export const getBulkUploadContent = (mode: BulkDrawerMode = 'import') => {
  const isUpdate = mode === 'update';
  if (isUpdate) {
    return [
      {
        title: 'Notes:',
        content: [
          <>Upload your Excel file to apply updates across existing campaigns, ad items, and creatives.</>,
          <>Maximum file size allowed: 5 MB.</>,
          <>Use the Update Template format. New file will override existing data.</>,
          <>After uploading, review changes and submit for approval.</>,
        ],
      },
    ];
  }
  return [
    {
      title: 'Notes:',
      content: [
        <>
          Upload an excel file containing your campaign, ad item, and creative details to create multiple ads at once.
        </>,
        <>Maximum file size allowed: 5 MB. </>,
        <>Please ensure your excel follows the provided template format to avoid errors.</>,
        <>After uploading, you will be able to review any errors or warnings before final submission.</>,
      ],
    },
  ];
};

export const getBulkUploadProgressContent = () => {
  return [
    {
      title: 'Upload started!',
      content: (
        <>
          Your bulk upload is now being processed. This may take a few moments depending on the data. Feel free to sit
          back and relax we’ll notify you once everything is complete. You can also check the status anytime by clicking
          on Bulk Campaign.
        </>
      ),
    },
  ];
};

export const getBulkUploadCompletedContent = () => {
  return [
    {
      title: 'Upload Completed!',
      content: <>Bulk Campaign Processing is Complete.</>,
    },
  ];
};

export const getBulkUpdateUploadContent = () => {
  return [
    {
      title: 'Notes:',
      content: [
        <>Upload your Excel file to apply updates across existing campaigns, ad items, and creatives.</>,
        <>Maximum file size allowed: 5 MB.</>,
        <>Use the Update Template format. New file will override existing data.</>,
        <>After uploading, review changes and submit for approval.</>,
      ],
    },
  ];
};

export const uploadStatusMsg = (status?: BackgroundJobStatusType): void => {
  if (status === BackgroundJobStatusType.Completed) {
    showAlert({ title: 'Bulk Campaign Uploaded Successfully !', variant: 'success' });
  } else if (status === BackgroundJobStatusType.Failed || status === BackgroundJobStatusType.Error) {
    showAlert({ title: 'Bulk Campaign Upload Failed.', variant: 'danger' });
  } else if (status === BackgroundJobStatusType.Cancelled) {
    showAlert({ title: 'Bulk Campaign Upload Cancelled.', variant: 'danger' });
  }
};

export const isTerminalBackgroundJobStatus = (status?: Maybe<BackgroundJobStatusType>) =>
  [
    BackgroundJobStatusType.Completed,
    BackgroundJobStatusType.Failed,
    BackgroundJobStatusType.Error,
    BackgroundJobStatusType.Cancelled,
  ].includes(status as BackgroundJobStatusType);

export const isJobCompleted = (status?: BackgroundJobStatusType) => {
  return [
    BackgroundJobStatusType.Failed,
    BackgroundJobStatusType.Cancelled,
    BackgroundJobStatusType.Completed,
  ].includes(status as BackgroundJobStatusType);
};

export const isBackgroundJobInProgress = (status?: Maybe<BackgroundJobStatusType>) => {
  return [BackgroundJobStatusType.Todo, BackgroundJobStatusType.InProgress].includes(status as BackgroundJobStatusType);
};
export const isBackgroundJobInQueue = (status: string) => {
  return status === BackgroundJobStatusType.Todo;
};
export const isBackgroundJobRunning = (status: string) => {
  return status === BackgroundJobStatusType.InProgress;
};
export const ALLOWED_FILE_TYPES = ['.xlsx'];
export type BulkDrawerMode = 'import' | 'update';

interface UseBulkCampaignImportHelperProps {
  setEnableFileImportSection?: (value: boolean) => void;
  onJobIdStore?: () => void;
  mode?: BulkDrawerMode;
}

const useBulkCampaignImportHelper = ({
  setEnableFileImportSection,
  mode = 'import',
  onJobIdStore,
}: UseBulkCampaignImportHelperProps = {}) => {
  const [fileUploads, setFileUploads] = useState<FileUpload[]>([]);
  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);
  const storageService = useMemo(() => new StorageService(), []);
  const [dragActive, setDragActive] = useState(false);
  const isUploadInProgress = fileUploads.some(item =>
    [FileUploadStatus.PENDING, FileUploadStatus.UPLOADING].includes(item.status),
  );

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && !isUploadInProgress) {
      handleFileUpload(files);
    }
  };

  const handleFileUpload = async (files: FileList) => {
    const fileSize = Array.from(files).reduce((total, file) => total + file.size, 0);
    for (let file of Array.from(files)) {
      const fileExtension = `.${file.name.split('.').pop()?.toLowerCase()}`;
      const isValidType = ALLOWED_FILE_TYPES.includes(fileExtension);
      if (!isValidType) {
        showAlert({ title: 'Please select a valid file', variant: 'danger' });
        return;
      }
    }

    if (fileSize > maxAllowedFileSize(5)) {
      showAlert({ title: 'File size should be less than 5 MB', variant: 'danger' });
      return;
    }

    const newUploads: FileUpload[] = Array.from(files).map(file => ({
      file,
      progress: 0,
      status: FileUploadStatus.PENDING,
    }));

    setFileUploads(prev => [...prev, ...newUploads]);
    Array.from(files).map((data, index) => onUpload(data, newUploads[index].file.name));
  };

  const onUpload = async (file: File, fileName: string) => {
    const abortController = new AbortController();
    const signal = abortController.signal;
    const startTime = Date.now();
    let lastLoaded = 0;
    let lastTime = startTime;
    const config = {
      onUploadProgress: (progressEvent: any) => {
        const now = Date.now();
        const loaded = progressEvent.loaded;
        const total = progressEvent.total;
        const progress = Math.round((loaded * 100) / total);

        // Calculate current speed (bytes per second)
        const timeElapsed = (now - lastTime) / 1000; // seconds
        const bytesUploaded = loaded - lastLoaded;
        const currentSpeed = timeElapsed > 0 ? bytesUploaded / timeElapsed : 0;

        // Calculate time remaining
        const bytesRemaining = total - loaded;
        const timeRemaining = currentSpeed > 0 ? bytesRemaining / currentSpeed : null;

        // Update progress for this specific file
        setFileUploads(prev =>
          prev.map(upload =>
            upload.file.name === fileName
              ? { ...upload, progress, abortController, status: FileUploadStatus.UPLOADING, timeRemaining }
              : upload,
          ),
        );
      },
      silent: true,
    };

    try {
      storageService.removeStorage('JOB_ID' as keyof typeof STORAGE_KEYS);
      const res =
        mode === 'update'
          ? await bulkCampaignService.uploadBulkCampaignUpdateTemplate(file, config, signal)
          : await bulkCampaignService.uploadBulkCampaignTemplate(file, config, signal);
      if (res) {
        const jobId = res.jobId;
        setFileUploads(prev =>
          prev.map(upload =>
            upload.file.name === fileName
              ? { ...upload, status: FileUploadStatus.COMPLETED, progress: 100, timeRemaining: 0 }
              : upload,
          ),
        );
        storageService.setStorage((STORAGE_KEYS.JOB_ID_NOTIFIED + jobId) as keyof typeof STORAGE_KEYS, 'true');
        showAlert({ title: 'Bulk Campaign Uploaded Successfully !', variant: 'success' });
        await mutate({ key: 'background-job', jobId });
        storageService.setStorage('JOB_ID' as keyof typeof STORAGE_KEYS, jobId);
        onJobIdStore?.();
        setEnableFileImportSection?.(true);
        return;
      }
    } catch (error) {
      // Update status to error
      setFileUploads(prev =>
        prev.map(upload =>
          upload.file.name === fileName
            ? {
                ...upload,
                status: FileUploadStatus.ERROR,
                error: error instanceof Error ? error.message : 'Upload failed',
              }
            : upload,
        ),
      );
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      handleFileUpload(files);
    }
    e.target.value = '';
  };

  const handleCancel = (fileName: string) => {
    setFileUploads(prev =>
      prev.map(upload => {
        if (upload.file.name === fileName && upload.status === FileUploadStatus.UPLOADING) {
          // Abort the specific file's upload
          if (upload.abortController) {
            upload.abortController.abort();
          }
          return {
            ...upload,
            status: FileUploadStatus.CANCELLED,
            timeRemaining: null,
          };
        }
        return upload;
      }),
    );
  };

  const handleBEProcessCancel = async (jobId: string) => {
    try {
      const res = await bulkCampaignService.CancelBackgroundJobById({ id: jobId }, { silent: true });
      if (res) {
        await mutate({ key: 'background-job', jobId });
        storageService.setStorage('JOB_ID' as keyof typeof STORAGE_KEYS, jobId);
        setFileUploads([]);
        setEnableFileImportSection?.(false);
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const getProgressIcon = (file: FileUpload) => {
    if (toTitleCase(file.status) === toTitleCase(FileUploadStatus.COMPLETED)) {
      return <CheckCircle2Icon size={25} className={styles.completed_icon} />;
    } else if (
      [toTitleCase(FileUploadStatus.PENDING), toTitleCase(FileUploadStatus.UPLOADING)].includes(
        toTitleCase(file.status),
      )
    ) {
      return <CloseIcon size={25} className={styles.cancel_icon} onClick={() => handleCancel(file.file.name)} />;
    } else if (toTitleCase(file.status) !== toTitleCase(FileUploadStatus.ERROR)) {
      return <CircleAlert size={25} className={styles.error_icon} />;
    }
  };

  const getBEProgressIcon = (jobData: BackgroundJob) => {
    if (jobData?.status === BackgroundJobStatusType.Completed) {
      return <CheckCircle2Icon size={25} className={styles.completed_icon} />;
    } else if (isBackgroundJobInQueue(jobData?.status)) {
      return <CloseIcon size={25} className={styles.cancel_icon} onClick={() => handleBEProcessCancel(jobData?.id)} />;
    } else if (isBackgroundJobRunning(jobData?.status)) {
      return <Rotate size={25} className={styles.progress_icon} />;
    } else if (jobData?.status === BackgroundJobStatusType.Failed) {
      return <CircleAlert size={25} className={styles.error_icon} />;
    }
  };

  const downloadTemplate = async () => {
    const res = await bulkCampaignService.downloadBulkCampaignTemplate();
    if (res) {
      await triggerDownloadByURL(res.downloadUrl);
    }
  };

  const downloadUpdateTemplate = async () => {
    const res = await bulkCampaignService.downloadBulkCampaignUpdateTemplate();
    if (res) {
      await triggerDownloadByURL(res.downloadUrl);
    }
  };

  const handleDownloadReport = async (id: string) => {
    if (!id) {
      showAlert({
        title: 'Report is not ready yet. Please try again once processing is complete.',
        variant: AlertVariant.INFO,
      });
      return;
    }
    try {
      showAlert({ title: 'Download is in progress...', variant: AlertVariant.INFO });

      const reportResponse = await new ReportService().downloadCsv(id);
      if (!reportResponse.data?.generateCsvFileUrl) {
        showAlert({ title: 'Your report is being prepared. Please try again soon', variant: 'danger' });
        return;
      }
      await triggerDownloadByURL(reportResponse.data.generateCsvFileUrl);
      const exportBulkJobId = storageService.getStorage('EXPORT_BULK_JOB_ID');
      if (exportBulkJobId) {
        storageService.removeStorage(STORAGE_KEYS.EXPORT_BULK_JOB_ID_NOTIFIED + exportBulkJobId);
      }
      storageService.removeStorage('EXPORT_BULK_JOB_ID' as keyof typeof STORAGE_KEYS);
      return;
    } catch (error) {
      console.error('Download failed:', error);
      showAlert({ title: 'Download failed. Please try again.', variant: 'danger' });
      showLoader(false);
    }
  };

  return {
    fileUploads,
    dragActive,
    isUploadInProgress,
    handleDrag,
    handleDrop,
    handleFileSelect,
    getProgressIcon,
    getBEProgressIcon,
    downloadTemplate,
    downloadUpdateTemplate,
    handleDownloadReport,
  };
};

export default useBulkCampaignImportHelper;
