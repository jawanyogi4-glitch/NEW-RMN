import { useRef, useCallback } from 'react';
import { colors } from '@/lib/material-ui/theme';
import { AlertCircleIcon } from '@/lib/icons/index';
import { getFileExtension } from '@/common/helpers';
import useDialog from '@/contexts/dialog/dialog.hook';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import AudienceService from '@/services/audience/audience.service';
import MediaService from '@/services/media/media.service';

interface UseFileUploadProps {
  onFileUpload: (signedUrl: string, fileName: string) => void;
  campaignDestination?: 'ONSITE' | 'OFFSITE';
}

export const useFileUpload = ({ onFileUpload }: UseFileUploadProps) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const filesToRemove = useRef<string[]>([]);
  const { showDialog } = useDialog();
  const { showAlert } = useAlert();
  const audienceService = new AudienceService();
  const mediaService = new MediaService();

  const processFile = useCallback(
    async (selectedFile: File) => {
      try {
        let validations: { title: string; message: string } | undefined = undefined;
        const MAX_FILE_SIZE = 30720; // 30MB
        const fileSizeKiloBytes = selectedFile.size / 1024;

        if (fileSizeKiloBytes > MAX_FILE_SIZE) {
          validations = {
            title: 'File too large',
            message: 'File size should be less than 30 MB. Please select a valid CSV file to continue',
          };
        }

        if (!validations?.title && !validations?.message) {
          const fileExtension = getFileExtension(selectedFile.name);
          if (fileExtension !== 'csv') {
            validations = {
              title: 'File type mismatch',
              message: `The file you have selected doesn't match with the acceptance criteria. Please select a valid CSV file to continue`,
            };
          }
        }

        if (validations?.title || validations?.message) {
          showDialog({
            title: validations.title,
            titleProps: {
              icon: <AlertCircleIcon color={colors.red400} />,
            },
            message: validations.message,
            confirmBtnProps: {
              text: 'Select Another File',
              color: 'info',
            },
            rejectBtnProps: {
              text: 'Cancel',
              color: 'inherit',
            },
            confirmHandler: () => {
              fileInputRef.current?.click?.();
              if (fileInputRef.current) fileInputRef.current.value = '';
            },
            rejectHandler: () => {},
          });
          return;
        }

        const sanitizedFileName = selectedFile.name.replace(/\s+/g, '_');
        const renamedFile = new File([selectedFile], sanitizedFileName, { type: selectedFile.type });
        const response = await audienceService.uploadCohortFile(renamedFile);

        if (response) {
          onFileUpload(response?.signedUrl, selectedFile.name);
        }
      } catch (error) {
        showAlert((error as any)?.message, AlertVariant.ERROR);
      }
    },
    [onFileUpload, showAlert, showDialog],
  );

  const handleFileSelect = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const { files } = event.target;
      if (files && files.length > 0) {
        await processFile(files[0]);
      }
    },
    [processFile],
  );

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    async (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      const { files } = event.dataTransfer;
      if (files && files.length > 0) {
        await processFile(files[0]);
      }
    },
    [processFile],
  );

  const removeFile = useCallback((fileUrl: string) => {
    filesToRemove.current.push(fileUrl);
  }, []);

  const deleteFiles = useCallback(async () => {
    if (filesToRemove.current?.length) {
      try {
        await Promise.all(filesToRemove.current.map(fileUrl => mediaService.deleteMediaFileById(fileUrl)));
        filesToRemove.current = [];
      } catch (_error) {
        // Silent fail for cleanup
      }
    }
  }, [audienceService]);

  return {
    fileInputRef,
    handleFileSelect,
    handleDragOver,
    handleDrop,
    removeFile,
    deleteFiles,
  };
};
