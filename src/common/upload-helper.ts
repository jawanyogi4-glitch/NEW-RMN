export enum FileUploadStatus {
  PENDING = 'pending',
  UPLOADING = 'uploading',
  COMPLETED = 'completed',
  ERROR = 'error',
  CANCELLED = 'cancelled',
}

export interface FileUpload {
  file: File;
  progress: number;
  status: FileUploadStatus;
  error?: string;
  timeRemaining?: number | null; // seconds
  abortController?: AbortController;
}

export const formatTimeRemaining = (seconds: number | null): string => {
  if (seconds === null || seconds === Infinity || isNaN(seconds)) {
    return 'Calculating...';
  }

  if (seconds < 60) {
    if (seconds === 0) {
      return '';
    }
    return `${Math.ceil(seconds)} seconds remaining`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.ceil(seconds % 60);
    return `${minutes} minutes ${remainingSeconds} seconds remaining`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours} hours ${minutes} minutes remaining`;
  }
};
