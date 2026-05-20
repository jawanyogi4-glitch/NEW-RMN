import { carterColors, CarterInput, CarterRadioGroup, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { ChangeEvent, useMemo, useRef } from 'react';
import Field from '@/components/field/field.component';
import CreativePreview from '@/components/creative-preview/creative-preview.component';
import { BOOLEAN_OPTIONS } from '@/common/picker-options';
import { BOOLEAN_ENUM } from '@/common/constants';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import FileUploadButton, { TFileUploadActions } from '@/components/button/file-upload.component';
import MediaService from '@/services/media/media.service';
import { showAlert, showDialog } from '@/redux/actions';
import { getMediaFileValidations } from '@/common/helpers';
import logger from '@/common/logger';
import styles from '../../styles/forms/video-ad-form.module.scss';
import { CreativeFormInput, useCreativeFormContext } from '../../context/creative-form.provider';
import MediaPicker from '../common/media-picker.component';

const VideoAdForm = () => {
  const { values, touched, errors, setFieldValue, handleChange, setValues } = useFormikContext<CreativeFormInput>();
  const { client } = useConfigs();
  const { isViewMode } = useCreativeFormContext();
  const fileUploadRef = useRef<TFileUploadActions>(null);
  const mediaService = useMemo(() => new MediaService(), []);

  const handleSubtitleFileRemove = async () => {
    try {
      if (values.subtitleUrl) {
        await mediaService.deleteMediaFileById(values?.subtitleUrl);
      }
      setFieldValue('subtitleUrl', '');
    } catch (error) {
      logger.error(error);
    }
  };

  const handleSubtitleFileUpload = async (selectedFile: File) => {
    try {
      const response = await mediaService.uploadMedia(selectedFile);
      if (response) {
        setFieldValue('subtitleUrl', response?.signedUrl);
      }
    } catch (error) {
      showAlert({ title: (error as any)?.message, variant: 'danger' });
    }
  };

  const validateSubtitleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target;
    if (files && files.length > 0) {
      const selectedFile = files[0];
      const validatedResponse = getMediaFileValidations(selectedFile, {
        maxFileSize: 5120,
        acceptedExtensions: ['srt', 'vtt'],
      });
      if (validatedResponse?.isRequired) {
        showAlert({ title: validatedResponse.message, variant: 'danger' });
        return;
      }
      if (validatedResponse) {
        showDialog({
          title: validatedResponse.title,
          description: validatedResponse.message,
          confirmButtonProps: {
            label: 'Yes, Continue',
            onClick: () => handleSubtitleFileUpload(selectedFile),
          },
          rejectButtonProps: {
            label: 'Select Another File',
            onClick: () => {
              if (fileUploadRef.current) {
                fileUploadRef.current.triggerFileSelection?.();
              }
            },
          },
        });
        return;
      }
      handleSubtitleFileUpload(selectedFile);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.section}>
        <Field label="Upload Creative" required errorMessage={errors.contentUrl}>
          <MediaPicker
            contentUrl={values.contentUrl ?? ''}
            mediaType="video"
            acceptTypes=".mp4, .mov"
            disabled={isViewMode}
            validations={{
              maxFileSize: 51200,
              acceptedExtensions: ['mp4', 'mov'],
            }}
            onMediaSelect={imageUrl => {
              setFieldValue('contentUrl', imageUrl);
              if (imageUrl) {
                mediaService.getVideoMetadataFromUrl(imageUrl).then(meta => {
                  setFieldValue('duration', meta?.durationSeconds ?? '');
                });
              } else {
                setFieldValue('duration', '');
              }
            }}
          />
        </Field>
        <Field label="Duration" required errorMessage={touched.duration && errors.duration}>
          <CarterInput
            placeholder="00"
            name="duration"
            disabled={isViewMode}
            value={values.duration ?? ''}
            onChange={handleChange}
            iconProps={{
              end: [{ icon: <Typography>seconds</Typography> }],
            }}
          />
        </Field>
        <Field label="Subtitle URL">
          <FileUploadButton
            ref={fileUploadRef}
            disabled={isViewMode}
            handleFileRemove={handleSubtitleFileRemove}
            fileUrl={values.subtitleUrl ?? ''}
            inputProps={{
              accept: '.srt, .vtt',
              onChange: validateSubtitleFile,
            }}
          />
        </Field>
        <Field label="Muted?">
          <CarterRadioGroup
            options={BOOLEAN_OPTIONS}
            radioFirst
            disabled={isViewMode}
            value={values.muted ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
            onValueChange={newValue => setFieldValue('muted', newValue === BOOLEAN_ENUM.YES)}
          />
        </Field>
        <div className={styles.skip_container}>
          <Field label="Skip-Ad Allowed ?">
            <CarterRadioGroup
              radioFirst
              options={BOOLEAN_OPTIONS}
              disabled={isViewMode}
              value={values.skipAllowed ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
              onValueChange={newValue => {
                setValues(prev => ({
                  ...prev,
                  skipAllowed: newValue === BOOLEAN_ENUM.YES,
                  skipTime: '00:00',
                }));
              }}
            />
          </Field>
          <Field label="Skip Time" fullWidth errorMessage={touched.skipTime && errors.skipTime}>
            <CarterInput
              name="skipTime"
              placeholder="Skip Time"
              disabled={!values.skipAllowed || isViewMode}
              value={values.skipTime as string}
              onChange={handleChange}
              iconProps={{
                end: [{ icon: <Typography>seconds</Typography> }],
              }}
            />
          </Field>
        </div>
        <div>
          <Field label="Click through Link">
            <CarterInput
              value={values.clickThroughUrl ?? ''}
              name="clickThroughUrl"
              onChange={handleChange}
              disabled={isViewMode}
              placeholder="Enter a Link"
            />
          </Field>
          <Typography fontSize="xs" verticalPadding="8px" color={carterColors['text-400']}>
            Click through link shall be within the {client?.name} domain
          </Typography>
        </div>
        <Field label="Alt Text">
          <CarterInput
            name="alternateText"
            data-testid="alt-text"
            disabled={!values.contentUrl || isViewMode}
            placeholder="Fill in the after uploading creative"
            value={values.alternateText ?? ''}
            onChange={handleChange}
          />
        </Field>
      </div>
      <div className={styles.section}>
        <CreativePreview content={values.contentUrl ?? ''} subtitleUrl={values.subtitleUrl} type="video" />
      </div>
    </div>
  );
};

export default VideoAdForm;
