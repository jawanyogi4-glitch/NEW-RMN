import { ChangeEvent, forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import isEmpty from 'lodash/isEmpty';
import useSWR from 'swr';
import { Button, carterColors, Tooltip, Typography } from 'shyftlabs-dsl';
import { CloseIcon, FilmIcon, InfoIcon, PlusIcon } from '@/lib/icons';
import MediaService from '@/services/media/media.service';
import { CircularProgress } from '@/lib/material-ui';
import { getMediaFileValidations, mediaSizeFromBytes, parseFileName, validateImageFromPicker } from '@/common/helpers';
import { showAlert, showDialog } from '@/redux/actions';
import logger from '@/common/logger';
import styles from '../../styles/common/media-picker.module.scss';

type TFileUploadActions = {
  triggerFileSelection: () => void;
};

interface IMediaPicker {
  ref?: any;
  contentUrl?: string;
  shouldDeleteImage?: boolean;
  validations?: Partial<{
    adSize: string;
    maxFileSize: number;
    acceptedExtensions: string[];
  }>;
  acceptTypes?: string;
  disabled?: boolean;
  mediaType?: 'image' | 'video';
  onMediaSelect?: (imageURL: string) => void;
}

const MediaPicker: React.FC<IMediaPicker> = forwardRef<TFileUploadActions, IMediaPicker>((props, ref) => {
  const {
    contentUrl = '',
    disabled,
    onMediaSelect = () => {},
    mediaType = 'image',
    acceptTypes = 'image/*',
    shouldDeleteImage = false,
    validations,
  } = props;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [mediaMeta, setMediaMeta] = useState<any>(null);
  const mediaService = useMemo(() => new MediaService(), []);

  useImperativeHandle(
    ref,
    () => {
      return {
        triggerFileSelection: () => {
          if (inputRef.current) {
            inputRef.current.click();
            inputRef.current.value = '';
          }
        },
      };
    },
    [],
  );

  const { isLoading: isLoadingFileMeta } = useSWR(
    { key: 'image-meta', contentUrl, mediaType },
    payload =>
      payload.contentUrl && payload.mediaType === 'image'
        ? Promise.all([
            mediaService.getMediaMetadata(payload.contentUrl),
            mediaService.getImageDimensionFromURL(payload.contentUrl),
          ])
        : undefined,
    {
      onSuccess: response => {
        let fileMeta = {};
        if (response?.[0]) {
          fileMeta = {
            ...fileMeta,
            ...response[0],
          };
        }
        if (response?.[1]) {
          fileMeta = {
            ...fileMeta,
            ...response[1],
          };
        }
        setMediaMeta(fileMeta);
      },
    },
  );

  const handleImageSelect = async (mediaFile: File) => {
    try {
      const response = await mediaService.uploadMedia(mediaFile);
      const sanitizedUrl = response?.signedUrl?.split(' ').join('');
      onMediaSelect?.(sanitizedUrl);
    } catch (error: any) {
      showAlert({ title: error?.data?.message || error?.message, variant: 'danger' });
    }
  };

  const resetInputField = () => {
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const validateSelectedImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const mediaFile = event.target.files?.[0];
    if (mediaFile) {
      if (validations?.acceptedExtensions || validations?.maxFileSize) {
        const validatedResponse = getMediaFileValidations(mediaFile, {
          maxFileSize: validations.maxFileSize,
          acceptedExtensions: validations.acceptedExtensions,
        });
        if (validatedResponse) {
          showDialog({
            title: validatedResponse.title,
            variant: 'warning',
            description: validatedResponse.message,
            confirmButtonProps: {
              label: 'Yes, Continue',
              onClick: () => {
                handleImageSelect(mediaFile);
                resetInputField();
              },
            },
            rejectButtonProps: {
              label: 'Select Another Media',
              onClick: () => {
                inputRef.current?.click();
                resetInputField();
              },
            },
          });
          return;
        }
      }
      if (!validations?.adSize) {
        handleImageSelect(mediaFile);
        return;
      }
      const isValid = await validateImageFromPicker(mediaFile, validations);
      if (isValid) {
        handleImageSelect(mediaFile);
      } else {
        showDialog({
          title: 'Ad Size Dimensions Mismatch',
          variant: 'warning',
          description:
            'The media you have selected does not appear to be matching with the ad-size selected. Are you sure you want to proceed ?',
          confirmButtonProps: {
            label: 'Yes, Continue',
            onClick: () => {
              handleImageSelect(mediaFile);
              resetInputField();
            },
          },
          rejectButtonProps: {
            label: 'Select Another Image',
            onClick: () => {
              inputRef.current?.click();
              resetInputField();
            },
          },
        });
      }
    }
  };

  const handleImageDelete = async () => {
    try {
      if (shouldDeleteImage) {
        await mediaService.deleteMediaFileById(contentUrl);
      }
      onMediaSelect?.('');
      resetInputField();
      setMediaMeta(null);
    } catch (error) {
      logger.error(error);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.image_container} data-noheight={mediaType === 'video' && !!contentUrl}>
        <input
          ref={inputRef}
          type="file"
          className={styles.input}
          accept={acceptTypes}
          name="filename"
          id="myFile"
          hidden
          onChange={validateSelectedImage}
        />
        {!contentUrl ? (
          <>
            <label className={styles.media_label} htmlFor="myFile" title="Media">
              <Button
                label="Add Media"
                onClick={() => inputRef.current?.click()}
                variant="tertiary"
                type="button"
                size="small"
                iconPosition="left"
                icon={<PlusIcon />}
                data-testid="creative-add-media-button"
              />
            </label>
          </>
        ) : (
          <div className={styles.upload_creative_image}>
            {mediaType === 'video' ? (
              <div className={styles.media_container} data-disabled={disabled}>
                <FilmIcon color={carterColors['text-800']} />
                <Typography trimLength={30}>{parseFileName(contentUrl)}</Typography>
              </div>
            ) : (
              <div className={styles.image_container}>
                <Image src={contentUrl} alt="Picked Image" fill objectFit="contain" />
              </div>
            )}
            {!disabled && (
              <Button
                variant="danger"
                size="small"
                icon={<CloseIcon color={carterColors['red-700']} />}
                onClick={() => handleImageDelete()}
                data-testid="creative-media-remove-button"
              />
            )}
          </div>
        )}
      </div>
      {(!isEmpty(mediaMeta) || isLoadingFileMeta) && (
        <div className={styles.file_meta_container}>
          <span>File Name: {mediaMeta?.fileName}</span>
          {isLoadingFileMeta ? (
            <CircularProgress size={'14px'} />
          ) : (
            <Tooltip
              title={
                <div className={styles.meta_tooltip_container}>
                  {mediaMeta.width && mediaMeta.height && (
                    <p>
                      <strong>Dimension:</strong>
                      {mediaMeta.width}(w) x {mediaMeta.height}(h)
                    </p>
                  )}
                  <p>
                    <strong>Size:</strong>
                    {mediaSizeFromBytes(mediaMeta.fileSize || 0)}
                  </p>
                </div>
              }
            >
              <InfoIcon />
            </Tooltip>
          )}
        </div>
      )}
    </div>
  );
});

export default MediaPicker;
