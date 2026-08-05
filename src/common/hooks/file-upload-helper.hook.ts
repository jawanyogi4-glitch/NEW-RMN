import { useCallback, useMemo, useState } from 'react';
import MediaService from '@/services/media/media.service';

export type FileUploadMode = 'legacy' | 'presigned';

type FileUploadHelperOptions = {
  uploadMode?: FileUploadMode;
};

type FileUploadHelperResult = {
  urls: string[];
  failures: string[];
};

const getUploadErrorMessage = (reason: unknown, fallback = 'Upload failed'): string => {
  if (reason instanceof Error) {
    return reason.message;
  }
  if (reason && typeof reason === 'object') {
    const r = reason as { data?: { message?: string }; message?: string };
    return r.data?.message ?? r.message ?? fallback;
  }
  return fallback;
};

const sanitizeUploadUrl = (raw?: string | null): string => raw?.split(/\s/).join('') ?? '';

const useFileUploadHelper = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mediaService = useMemo(() => new MediaService(), []);

  const uploadFiles = useCallback(
    async (files: File[], options?: FileUploadHelperOptions): Promise<FileUploadHelperResult> => {
      const uploadMode = options?.uploadMode ?? 'presigned';
      setIsLoading(true);
      setError(null);

      try {
        const settled = await Promise.allSettled(
          files.map(file =>
            uploadMode === 'legacy'
              ? mediaService.uploadMedia(file, file.name)
              : mediaService.uploadMediaViaPresignedUrl(file, file.name),
          ),
        );

        const urls: string[] = [];
        const failures: string[] = [];

        settled.forEach((result, i) => {
          const label = files[i]?.name ?? `File ${i + 1}`;
          if (result.status === 'fulfilled') {
            const sanitized = sanitizeUploadUrl(result.value.downloadUrl || result.value.signedUrl);
            if (sanitized) {
              urls.push(sanitized);
            } else {
              failures.push(`${label}: empty upload URL`);
            }
          } else {
            failures.push(`${label}: ${getUploadErrorMessage(result.reason)}`);
          }
        });

        if (failures.length > 0) {
          const preview = failures.slice(0, 2).join(' · ');
          const more = failures.length > 2 ? ` (+${failures.length - 2} more)` : '';
          setError(`${failures.length} of ${files.length} failed: ${preview}${more}`);
        }

        return { urls, failures };
      } catch (err: unknown) {
        const message = getUploadErrorMessage(err, 'Failed to upload file. Please try again.');
        setError(message);
        return { urls: [], failures: [message] };
      } finally {
        setIsLoading(false);
      }
    },
    [mediaService],
  );

  return {
    uploadFiles,
    isLoading,
    error,
  };
};

export default useFileUploadHelper;
