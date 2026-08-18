import { getFileExtension } from '@/common/helpers';
import AudienceService from '@/services/audience/audience.service';
import MediaService from '@/services/media/media.service';

const MAX_FILE_SIZE_KB = 30720; // 30MB

export type CohortCsvValidationError = {
  title: string;
  message: string;
};

type CohortCsvUploadResult = {
  signedUrl: string;
  fileName: string;
};

const validateCohortCsvFile = (file: File): CohortCsvValidationError | null => {
  const fileSizeKiloBytes = file.size / 1024;

  if (fileSizeKiloBytes > MAX_FILE_SIZE_KB) {
    return {
      title: 'File too large',
      message: 'File size should be less than 30 MB. Please select a valid CSV file to continue',
    };
  }

  if (getFileExtension(file.name) !== 'csv') {
    return {
      title: 'File type mismatch',
      message: `The file you have selected doesn't match with the acceptance criteria. Please select a valid CSV file to continue`,
    };
  }

  return null;
};

export const uploadCohortCsvFile = async (file: File): Promise<CohortCsvUploadResult> => {
  const validationError = validateCohortCsvFile(file);
  if (validationError) {
    throw validationError;
  }

  const sanitizedFileName = file.name.replace(/\s+/g, '_');
  const renamedFile = new File([file], sanitizedFileName, { type: file.type });
  const response = await new AudienceService().uploadCohortFile(renamedFile);

  if (!response?.signedUrl) {
    throw new Error('Failed to upload file');
  }

  return {
    signedUrl: response.signedUrl,
    fileName: file.name,
  };
};

export const deleteCohortMediaFiles = async (fileUrls: string[]): Promise<void> => {
  if (!fileUrls.length) return;

  const mediaService = new MediaService();
  try {
    await Promise.all(fileUrls.map(fileUrl => mediaService.deleteMediaFileById(fileUrl)));
  } catch {
    // Silent fail for cleanup
  }
};
