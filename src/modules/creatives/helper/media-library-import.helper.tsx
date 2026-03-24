import { useEffect, useMemo, useState } from 'react';
import MediaLibraryService from '@/services/bulk/media-library/media-library.service';
import { showAlert } from '@/redux/actions';
import { FileUpload, FileUploadStatus } from '@/common/upload-helper';
import { CheckCircle2Icon, CircleAlert, CloseIcon } from '@/lib/icons';
import styles from '../styles/media-library-import.module.scss';

const useMediaLibraryImportHelper = ({
  advertiserId,
  allowedFileTypes,
  handleUploadComplete,
}: {
  advertiserId: string;
  allowedFileTypes: string[];
  handleUploadComplete?: () => void;
}) => {
  const [fileUploads, setFileUploads] = useState<FileUpload[]>([]);
  const mediaLibraryService = useMemo(() => new MediaLibraryService(), []);
  const [dragActive, setDragActive] = useState(false);
  const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB in bytes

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
    if (files && advertiserId !== '' && !isUploadInProgress) {
      handleFileUpload(files);
    }
  };

  useEffect(() => {
    if (fileUploads.length > 0) {
      const activeUploads = fileUploads.some(upload =>
        [FileUploadStatus.PENDING, FileUploadStatus.UPLOADING].includes(upload.status),
      );

      const completedUploads = fileUploads.some(item => item.status === FileUploadStatus.COMPLETED);

      // If no active uploads and some files were completed
      if (!activeUploads && completedUploads) {
        if (handleUploadComplete) {
          handleUploadComplete();
        } else {
          window.location.reload();
        }
      }
    }
  }, [fileUploads]);

  const handleFileUpload = async (files: FileList) => {
    const fileSize = Array.from(files).reduce((total, file) => total + file.size, 0);
    for (let file of Array.from(files)) {
      const fileExtension = file.name.toLowerCase().match(/\.([^.]+)$/)?.[1];
      const isValidType = allowedFileTypes.some(type =>
        type === 'image/*' ? file.type.startsWith('image/') : type.toLowerCase().includes(fileExtension ?? ''),
      );
      if (!isValidType) {
        showAlert({ title: 'Please select a valid image/video file', variant: 'danger' });
        return;
      }
    }

    if (fileSize > MAX_FILE_SIZE) {
      showAlert({ title: 'File size should be less than 20 MB', variant: 'danger' });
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
      await mediaLibraryService.createMediaCatalog(advertiserId, file, config, signal);

      // Update status to completed
      setFileUploads(prev =>
        prev.map(upload =>
          upload.file.name === fileName
            ? { ...upload, status: FileUploadStatus.COMPLETED, progress: 100, timeRemaining: 0 }
            : upload,
        ),
      );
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

  const getProgressIcon = (file: FileUpload) => {
    if (file.status === FileUploadStatus.COMPLETED) {
      return <CheckCircle2Icon size={25} className={styles.completed_icon} />;
    } else if ([FileUploadStatus.PENDING, FileUploadStatus.UPLOADING].includes(file.status)) {
      return <CloseIcon size={25} className={styles.cancel_icon} onClick={() => handleCancel(file.file.name)} />;
    } else if (file.status !== FileUploadStatus.ERROR) {
      return <CircleAlert size={25} className={styles.error_icon} />;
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
  };
};

export default useMediaLibraryImportHelper;
