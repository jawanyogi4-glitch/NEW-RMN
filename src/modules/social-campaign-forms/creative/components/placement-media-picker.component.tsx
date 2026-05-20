import { ChangeEvent, forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import isEmpty from 'lodash/isEmpty';
import useSWR from 'swr';
import { Button, carterColors, Tooltip, Typography } from 'shyftlabs-dsl';
import { CloseIcon, FilmIcon, InfoIcon, PlusIcon, PlayIcon } from '@/lib/icons';
import MediaService from '@/services/media/media.service';
import { CircularProgress } from '@/lib/material-ui';
import { showAlert, showDialog } from '@/redux/actions';
import logger from '@/common/logger';
import {
  getMediaFileValidations,
  mediaSizeFromBytes,
  parseFileName,
  readImageDimensionsFromFile,
  validateImageFromPicker,
} from '../../helpers/placement-media-picker.helper';
import styles from '../styles/placement-media-picker.module.scss';

type TFileUploadActions = {
  resetInputField: () => void;
};

interface IMediaPicker {
  ref?: any;
  contentUrl?: string | string[];
  shouldDeleteImage?: boolean;
  validations?: Partial<{
    adSize: string;
    maxFileSize: number;
    acceptedExtensions: string[];
    maxDuration?: number;
    minDuration?: number;
    maxVideoDimensions?: { width: number; height: number };
    minVideoDimensions?: { width: number; height: number };
  }>;
  acceptTypes?: string;
  disabled?: boolean;
  mediaType?: 'image' | 'video' | 'both';
  multiple?: boolean;
  fetchMetadata?: boolean;
  maxFiles?: number;
  currentCount?: number;
  /** Optional map of uploaded URL → dimensions measured from the local File (avoids CDN Image probe failures). */
  onMediaSelect?: (
    imageURL: string | string[],
    dimensionHints?: Record<string, { width: number; height: number }>,
  ) => void;
}

interface MediaMetadata {
  fileName?: string;
  width?: number;
  height?: number;
  fileSize?: number;
  duration?: number; // For video duration
  mimeType?: string; // To distinguish between image and video
}

const PlacementMediaPicker: React.FC<IMediaPicker> = forwardRef<TFileUploadActions, IMediaPicker>((props, ref) => {
  const {
    contentUrl = '',
    disabled,
    onMediaSelect = () => {},
    mediaType = 'image',
    acceptTypes,
    shouldDeleteImage = false,
    validations,
    fetchMetadata = true,
    multiple = false,
    currentCount = 0,
    maxFiles = 10,
  } = props;

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [mediaMeta, setMediaMeta] = useState<MediaMetadata[] | MediaMetadata | null>(null);
  const [_uploadingStates, setUploadingStates] = useState<Record<number, boolean>>({});
  const [videoPreviewUrls, setVideoPreviewUrls] = useState<Record<string, string>>({});
  const mediaService = useMemo(() => new MediaService(), []);

  useImperativeHandle(
    ref,
    () => {
      return {
        resetInputField: () => {
          if (inputRef.current) {
            inputRef.current.value = '';
          }
        },
      };
    },
    [],
  );

  // Convert contentUrl to array for consistent handling
  const contentUrls = Array.isArray(contentUrl) ? contentUrl : contentUrl ? [contentUrl] : [];
  const hasContent = contentUrls.length > 0;

  // Determine accept types based on mediaType
  const getAcceptTypes = () => {
    if (acceptTypes) return acceptTypes;
    switch (mediaType) {
      case 'image':
        return 'image/*';
      case 'video':
        return 'video/*';
      default:
        return 'image/*,video/*';
    }
  };

  // Helper function to determine if a URL is a video
  const isVideoUrl = (url: string): boolean => {
    const videoExtensions = ['.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm', '.mkv'];
    return videoExtensions?.some(ext => url?.toLowerCase().includes(ext));
  };

  // Helper function to get video thumbnail
  const getVideoThumbnail = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      video.addEventListener('loadedmetadata', () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        video.currentTime = 1; // Seek to 1 second
      });

      video.addEventListener('seeked', () => {
        if (ctx) {
          ctx.drawImage(video, 0, 0);
          const thumbnail = canvas.toDataURL('image/jpeg');
          resolve(thumbnail);
        } else {
          reject(new Error('Canvas context not available'));
        }
      });

      video.addEventListener('error', reject);
      video.src = URL.createObjectURL(file);
    });
  };

  // Helper function to get video metadata
  const getVideoMetadata = (file: File): Promise<{ duration: number; width: number; height: number }> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');

      video.addEventListener('loadedmetadata', () => {
        resolve({
          duration: video.duration,
          width: video.videoWidth,
          height: video.videoHeight,
        });
      });

      video.addEventListener('error', reject);
      video.src = URL.createObjectURL(file);
    });
  };

  // Helper function to get video dimensions from URL
  const getVideoDimensionsFromURL = (url: string): Promise<{ width: number; height: number } | null> => {
    return new Promise(resolve => {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';

      video.addEventListener('loadedmetadata', () => {
        resolve({
          width: video.videoWidth,
          height: video.videoHeight,
        });
      });

      video.addEventListener('error', () => {
        logger.error('Failed to load video dimensions for:', url);
        resolve(null);
      });

      video.src = url;
    });
  };

  const { isLoading: isLoadingFileMeta } = useSWR(
    fetchMetadata ? { key: 'media-meta', contentUrls, mediaType, multiple } : undefined,
    async payload => {
      if (!payload.contentUrls.length) {
        return undefined;
      }

      if (payload.multiple) {
        // Handle multiple media files
        const promises = payload.contentUrls.map(async url => {
          const isVideo = isVideoUrl(url);
          if (isVideo) {
            // For videos, get metadata and dimensions separately
            return [await mediaService.getMediaMetadata(url), await getVideoDimensionsFromURL(url)];
          } else {
            // For images, use existing logic
            return Promise.all([mediaService.getMediaMetadata(url), mediaService.getImageDimensionFromURL(url)]);
          }
        });
        return Promise.all(promises);
      } else {
        // Handle single media file (backward compatibility)
        const isVideo = isVideoUrl(payload.contentUrls[0]);
        if (isVideo) {
          return [
            await mediaService.getMediaMetadata(payload.contentUrls[0]),
            await getVideoDimensionsFromURL(payload.contentUrls[0]),
          ];
        } else {
          return Promise.all([
            mediaService.getMediaMetadata(payload.contentUrls[0]),
            mediaService.getImageDimensionFromURL(payload.contentUrls[0]),
          ]);
        }
      }
    },
    {
      onSuccess: response => {
        if (!response) return;

        if (multiple && Array.isArray(response)) {
          // Handle multiple media metadata
          const metaArray = response.map(([metaResponse, dimensionResponse]) => {
            let fileMeta: MediaMetadata = {};
            if (metaResponse) {
              fileMeta = { ...fileMeta, ...metaResponse };
            }
            if (dimensionResponse) {
              fileMeta = { ...fileMeta, ...dimensionResponse };
            }
            return fileMeta;
          });
          setMediaMeta(metaArray);
        } else if (Array.isArray(response) && response.length === 2) {
          // Handle single media metadata (backward compatibility)
          let fileMeta: MediaMetadata = {};
          if (response[0]) {
            fileMeta = { ...fileMeta, ...response[0] };
          }
          if (response[1]) {
            fileMeta = { ...fileMeta, ...response[1] };
          }
          setMediaMeta(fileMeta);
        }
      },
    },
  );

  const resetInputField = () => {
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleMediaSelect = async (mediaFiles: FileList) => {
    const files = Array.from(mediaFiles);

    if (multiple) {
      // Check if adding these files would exceed the limit
      if (contentUrls.length + files.length > maxFiles) {
        showAlert({
          title: `Maximum ${maxFiles} files allowed`,
          variant: 'danger',
        });
        return;
      }

      const uploadPromises = files.map(async (file, index) => {
        setUploadingStates(prev => ({ ...prev, [index]: true }));
        try {
          const response = await mediaService.uploadMedia(file);
          const sanitizedUrl = response?.signedUrl?.split(' ').join('');

          // Generate thumbnail for videos
          if (file.type.startsWith('video/') && sanitizedUrl) {
            try {
              const thumbnail = await getVideoThumbnail(file);
              setVideoPreviewUrls(prev => ({ ...prev, [sanitizedUrl]: thumbnail }));
            } catch (error) {
              logger.warn('Failed to generate video thumbnail:', error);
            }
          }

          let dims: { width: number; height: number } | undefined;
          if (sanitizedUrl && file.type.startsWith('image/')) {
            const d = await readImageDimensionsFromFile(file);
            if (d) dims = d;
          }

          setUploadingStates(prev => ({ ...prev, [index]: false }));
          return { url: sanitizedUrl, dims };
        } catch (error) {
          setUploadingStates(prev => ({ ...prev, [index]: false }));
          const errorMessage = (error as any)?.message || (typeof error === 'string' ? error : String(error));
          showAlert({ title: errorMessage, variant: 'danger' });
          return { url: null as string | null, dims: undefined };
        }
      });

      const uploadedUrls = await Promise.all(uploadPromises);
      const validPairs = uploadedUrls.filter(
        (p): p is { url: string; dims?: { width: number; height: number } } => p.url !== null,
      );
      const validUrls = validPairs.map(p => p.url);
      const dimensionHints: Record<string, { width: number; height: number }> = {};
      validPairs.forEach(p => {
        if (p.dims) dimensionHints[p.url] = p.dims;
      });

      if (validUrls.length > 0) {
        const newUrls = [...contentUrls, ...validUrls];
        onMediaSelect?.(newUrls, dimensionHints);
      }
    } else {
      // Single file upload (backward compatibility)
      try {
        const response = await mediaService.uploadMedia(files[0]);
        const sanitizedUrl = response?.signedUrl?.split(' ').join('');

        // Generate thumbnail for video
        if (files[0].type.startsWith('video/') && sanitizedUrl) {
          try {
            const thumbnail = await getVideoThumbnail(files[0]);
            setVideoPreviewUrls(prev => ({ ...prev, [sanitizedUrl]: thumbnail }));
          } catch (error) {
            logger.warn('Failed to generate video thumbnail:', error);
          }
        }

        let dimensionHints: Record<string, { width: number; height: number }> | undefined;
        if (sanitizedUrl && files[0].type.startsWith('image/')) {
          const d = await readImageDimensionsFromFile(files[0]);
          if (d) dimensionHints = { [sanitizedUrl]: d };
        }

        onMediaSelect?.(sanitizedUrl, dimensionHints);
      } catch (error) {
        const errorMessage = (error as any)?.message || (typeof error === 'string' ? error : String(error));
        showAlert({ title: errorMessage, variant: 'danger' });
      }
    }
  };

  const validateSelectedFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    const files = Array.from(selectedFiles);

    // Validate each file
    const validationPromises = files.map(async file => {
      const isVideo = file.type.startsWith('video/');

      // File size and extension validation
      if (validations?.acceptedExtensions || validations?.maxFileSize) {
        const validatedResponse = getMediaFileValidations(file, {
          maxFileSize: validations.maxFileSize,
          acceptedExtensions: validations.acceptedExtensions,
        });
        if (validatedResponse) {
          return { file, validation: validatedResponse };
        }
      }

      // Video-specific validations
      if (
        isVideo &&
        (validations?.maxDuration ||
          validations?.minDuration ||
          validations?.maxVideoDimensions ||
          validations?.minVideoDimensions)
      ) {
        try {
          const videoMeta = await getVideoMetadata(file);

          // Duration validation
          if (validations.maxDuration && videoMeta.duration > validations.maxDuration) {
            return {
              file,
              validation: {
                title: 'Video Duration Too Long',
                message: `The video "${file.name}" is ${Math.round(videoMeta.duration)}s long, but maximum allowed is ${
                  validations.maxDuration
                }s.`,
              },
            };
          }

          if (validations.minDuration && videoMeta.duration < validations.minDuration) {
            return {
              file,
              validation: {
                title: 'Video Duration Too Short',
                message: `The video "${file.name}" is ${Math.round(
                  videoMeta.duration,
                )}s long, but minimum required is ${validations.minDuration}s.`,
              },
            };
          }

          // Dimension validation
          if (validations.maxVideoDimensions) {
            const { width: maxW, height: maxH } = validations.maxVideoDimensions;
            if (videoMeta.width > maxW || videoMeta.height > maxH) {
              return {
                file,
                validation: {
                  title: 'Video Dimensions Too Large',
                  message: `The video "${file.name}" is ${videoMeta.width}x${videoMeta.height}, but maximum allowed is ${maxW}x${maxH}.`,
                },
              };
            }
          }

          if (validations.minVideoDimensions) {
            const { width: minW, height: minH } = validations.minVideoDimensions;
            if (videoMeta.width < minW || videoMeta.height < minH) {
              return {
                file,
                validation: {
                  title: 'Video Dimensions Too Small',
                  message: `The video "${file.name}" is ${videoMeta.width}x${videoMeta.height}, but minimum required is ${minW}x${minH}.`,
                },
              };
            }
          }
        } catch (error) {
          logger.error(error);
          return {
            file,
            validation: {
              title: 'Video Processing Error',
              message: `Unable to process video "${file.name}". Please ensure it's a valid video file.`,
            },
          };
        }
      }

      // Ad size validation for images (existing logic)
      if (validations?.adSize && !isVideo) {
        const isValid = await validateImageFromPicker(file, validations);
        if (!isValid) {
          return {
            file,
            validation: {
              title: 'Ad Size Dimensions Mismatch',
              message: `The file "${file.name}" does not match the selected ad-size dimensions.`,
            },
          };
        }
      }

      return { file, validation: null };
    });

    const validationResults = await Promise.all(validationPromises);
    const failedValidations = validationResults.filter(result => result.validation);

    if (failedValidations.length > 0) {
      // Show dialog for validation failures
      const failedFileNames = failedValidations.map(f => f.file.name).join(', ');
      showDialog({
        title: 'File Validation Issues',
        variant: 'warning',
        description: `Some files have validation issues: ${failedFileNames}. Do you want to continue with all files?`,
        confirmButtonProps: {
          label: 'Yes, Continue',
          onClick: () => {
            handleMediaSelect(selectedFiles);
            resetInputField();
          },
        },
        rejectButtonProps: {
          label: 'Select Different Files',
          onClick: () => {
            inputRef.current?.click();
            resetInputField();
          },
        },
      });
      return;
    }

    // All validations passed
    await handleMediaSelect(selectedFiles);
  };

  const handleMediaDelete = async (indexToDelete?: number) => {
    try {
      if (multiple && typeof indexToDelete === 'number') {
        // Delete specific media from multiple selection
        const urlToDelete = contentUrls[indexToDelete];
        if (shouldDeleteImage && urlToDelete) {
          await mediaService.deleteMediaFileById(urlToDelete);
        }

        // Clean up video preview URLs
        if (videoPreviewUrls[urlToDelete]) {
          const { [urlToDelete]: _removed, ...rest } = videoPreviewUrls;
          setVideoPreviewUrls(rest);
        }

        const newUrls = contentUrls.filter((_, index) => index !== indexToDelete);
        onMediaSelect?.(newUrls);

        if (Array.isArray(mediaMeta)) {
          const newMeta = mediaMeta.filter((_, index) => index !== indexToDelete);
          setMediaMeta(newMeta.length > 0 ? newMeta : null);
        }
      } else {
        if (shouldDeleteImage) {
          if (multiple) {
            await Promise.all(contentUrls.map(url => mediaService.deleteMediaFileById(url)));
          } else {
            await mediaService.deleteMediaFileById(contentUrls[0]);
          }
        }

        // Clean up video preview URLs
        setVideoPreviewUrls({});

        onMediaSelect?.(multiple ? [] : '');
        resetInputField();
        setMediaMeta(null);
      }
    } catch (error) {
      const errorMessage = (error as any)?.message || (typeof error === 'string' ? error : String(error));
      showAlert({ title: errorMessage, variant: 'danger' });
    }
  };

  const renderMediaPreview = () => {
    if (!hasContent) {
      return (
        <>
          <input
            ref={inputRef}
            type="file"
            accept={getAcceptTypes()}
            name="filename"
            id="myFile"
            hidden
            multiple={multiple}
            onChange={validateSelectedFiles}
          />
          <label className={styles.media_label} htmlFor="myFile" title="Media">
            <Button
              label={multiple ? 'Add Media Files' : 'Add Media'}
              onClick={() => inputRef.current?.click()}
              variant="tertiary"
              type="button"
              size="small"
              iconPosition="left"
              icon={<PlusIcon />}
            />
          </label>
        </>
      );
    }

    if (multiple) {
      return (
        <div className={styles.multiple_media_container}>
          {contentUrls.map((url, index) => {
            const isVideo = isVideoUrl(url);
            return (
              <div key={`${url}-${index}`} className={styles.media_item}>
                {isVideo ? (
                  <div className={styles.video_container}>
                    {videoPreviewUrls[url] ? (
                      <div className={styles.video_thumbnail_container}>
                        <Image src={videoPreviewUrls[url]} alt={`Video ${index + 1}`} fill objectFit="cover" />
                        <div className={styles.video_play_overlay}>
                          <PlayIcon color={carterColors['white']} size="24" />
                        </div>
                      </div>
                    ) : (
                      <div className={styles.media_container} data-disabled={disabled}>
                        <FilmIcon color={carterColors['text-800']} />
                        <Typography trimLength={20}>{parseFileName(url)}</Typography>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={styles.image_container}>
                    <Image src={url} alt={`Media ${index + 1}`} fill objectFit="contain" />
                  </div>
                )}
                {!disabled && (
                  <Button
                    variant="danger"
                    size="small"
                    icon={<CloseIcon color={carterColors['red-700']} />}
                    onClick={() => handleMediaDelete(index)}
                  />
                )}
              </div>
            );
          })}
          {contentUrls.length < maxFiles && (
            <div className={styles.add_more_container}>
              <Button
                label="Add More"
                onClick={() => inputRef.current?.click()}
                variant="tertiary"
                type="button"
                size="small"
                iconPosition="left"
                icon={<PlusIcon />}
              />
              <input
                ref={inputRef}
                type="file"
                accept={getAcceptTypes()}
                name="filename"
                hidden
                multiple
                onChange={validateSelectedFiles}
              />
            </div>
          )}
        </div>
      );
    } else {
      // Single media preview (backward compatibility)
      const isVideo = isVideoUrl(contentUrls[0]);
      return (
        <div className={styles.upload_creative_image}>
          {isVideo ? (
            <div className={styles.video_container}>
              {videoPreviewUrls[contentUrls[0]] ? (
                <div className={styles.video_thumbnail_container}>
                  <Image src={videoPreviewUrls[contentUrls[0]]} alt="Video Preview" fill objectFit="cover" />
                  <div className={styles.video_play_overlay}>
                    <PlayIcon color={carterColors['white']} size="32" />
                  </div>
                </div>
              ) : (
                <div className={styles.media_container} data-disabled={disabled}>
                  <FilmIcon color={carterColors['text-800']} />
                  <Typography trimLength={30}>{parseFileName(contentUrls[0])}</Typography>
                </div>
              )}
            </div>
          ) : (
            <div className={styles.image_container}>
              <Image src={contentUrls[0]} alt="Picked Image" fill objectFit="contain" />
            </div>
          )}
          {!disabled && (
            <Button
              variant="danger"
              size="small"
              icon={<CloseIcon color={carterColors['red-700']} />}
              onClick={() => handleMediaDelete()}
            />
          )}
        </div>
      );
    }
  };

  const renderFileMetadata = () => {
    if (isEmpty(mediaMeta) && !isLoadingFileMeta) return null;

    if (multiple && Array.isArray(mediaMeta)) {
      return (
        <div className={styles.multiple_file_meta_container}>
          {mediaMeta.map((meta, index) => {
            const isVideo = meta?.mimeType?.startsWith('video/') || isVideoUrl(contentUrls[index]);
            return (
              <div key={index} className={styles.file_meta_container}>
                <span>
                  {isVideo ? 'Video' : 'Image'} {index + 1}: {meta?.fileName}
                </span>
                {isLoadingFileMeta ? (
                  <CircularProgress size={'14px'} />
                ) : (
                  <Tooltip
                    title={
                      <div className={styles.meta_tooltip_container}>
                        {meta.width && meta.height && (
                          <p>
                            <strong>Dimension:</strong>
                            {meta.width}(w) x {meta.height}(h)
                          </p>
                        )}
                        {meta.duration && (
                          <p>
                            <strong>Duration:</strong>
                            {Math.round(meta.duration)}s
                          </p>
                        )}
                        <p>
                          <strong>Size:</strong>
                          {mediaSizeFromBytes(meta.fileSize || 0)}
                        </p>
                      </div>
                    }
                  >
                    <InfoIcon />
                  </Tooltip>
                )}
              </div>
            );
          })}
        </div>
      );
    } else {
      // Single file metadata (backward compatibility)
      const meta = mediaMeta as MediaMetadata;
      const isVideo = meta?.mimeType?.startsWith('video/') || isVideoUrl(contentUrls[0]);
      return (
        <div className={styles.file_meta_container}>
          <span>
            {isVideo ? 'Video' : 'Image'} Name: {meta?.fileName}
          </span>
          {isLoadingFileMeta ? (
            <CircularProgress size={'14px'} />
          ) : (
            <Tooltip
              title={
                <div className={styles.meta_tooltip_container}>
                  {meta?.width && meta?.height && (
                    <p>
                      <strong>Dimension:</strong>
                      {meta.width}(w) x {meta.height}(h)
                    </p>
                  )}
                  {meta?.duration && (
                    <p>
                      <strong>Duration:</strong>
                      {Math.round(meta.duration)}s
                    </p>
                  )}
                  <p>
                    <strong>Size:</strong>
                    {mediaSizeFromBytes(meta?.fileSize || 0)}
                  </p>
                </div>
              }
            >
              <InfoIcon />
            </Tooltip>
          )}
        </div>
      );
    }
  };

  return (
    <div className={styles.container}>
      <div
        className={styles.image_container}
        data-noheight={(mediaType === 'video' || mediaType === 'both') && hasContent}
      >
        {renderMediaPreview()}
      </div>
      {renderFileMetadata()}
      {multiple && (
        <div className={styles.file_count_info}>
          <Typography variant="caption-regular">
            {contentUrls.length || currentCount} of {maxFiles} files selected
          </Typography>
        </div>
      )}
    </div>
  );
});

export default PlacementMediaPicker;
