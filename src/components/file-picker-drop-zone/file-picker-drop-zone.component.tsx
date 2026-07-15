import { carterColors, Typography } from 'shyftlabs-dsl';
import { forwardRef, useId, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Skeleton } from '@/lib/material-ui';
import { showAlert } from '@/redux/actions';
import MediaService from '@/services/media/media.service';
import UnifiedCreativeAssetPreview, {
  type UnifiedCreativeAssetPreviewProps,
  // eslint-disable-next-line max-len
} from '@/modules/social-campaign-forms/creative/components/unified-creative-form/common/unified-creative-asset-preview/unified-creative-asset-preview.component';
import { filesToFileList, getAcceptDropZoneIcon, partitionFilesByAccept } from './file-picker-drop-zone-accept.helper';
import styles from './file-picker-drop-zone.module.scss';

type IFilePickerDropzoneBase = {
  disabled?: boolean;
  loading?: boolean;
  acceptTypes?: string;
  secondaryTitle?: string;
  multiple?: boolean;
  className?: string;
  assetPreview?: UnifiedCreativeAssetPreviewProps;
};

export type FilePickerUploadMode = 'legacy' | 'presigned';

/** Passes selected files to the parent without uploading. */
type IFilePickerDropzoneRawFiles = IFilePickerDropzoneBase & {
  uploadOnSelect?: false;
  handleFileSelect: (files: FileList) => void;
};

/** Uploads via media API, then passes resulting URLs to the parent. */
type IFilePickerDropzoneWithUpload = IFilePickerDropzoneBase & {
  uploadOnSelect: true;
  /** @default 'presigned' */
  uploadMode?: FilePickerUploadMode;
  handleFileSelect: (urls: string[]) => void;
};

export type IFilePickerDropzoneProps = IFilePickerDropzoneRawFiles | IFilePickerDropzoneWithUpload;

export type FilePickerDropzoneHandle = {
  /** Opens the native file picker (same as clicking the drop zone). */
  openFilePicker: () => void;
};

const FilePickerDropzone = forwardRef<FilePickerDropzoneHandle, IFilePickerDropzoneProps>((props, ref) => {
  const { disabled = false, loading = false, acceptTypes, secondaryTitle, multiple, className, assetPreview } = props;

  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const mediaService = useMemo(() => new MediaService(), []);

  const resetInput = () => {
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const uploadFiles = async (files: FileList) => {
    if (!props.uploadOnSelect) {
      return;
    }
    const uploadMode = props.uploadMode ?? 'presigned';
    setIsUploading(true);
    try {
      const fileArray = Array.from(files);
      const toUpload = multiple ? fileArray : fileArray.slice(0, 1);
      const settled = await Promise.allSettled(
        toUpload.map(file =>
          uploadMode === 'legacy'
            ? mediaService.uploadMedia(file, file.name)
            : mediaService.uploadMediaViaPresignedUrl(file, file.name),
        ),
      );

      const urls: string[] = [];
      const failures: string[] = [];

      settled.forEach((result, i) => {
        const label = toUpload[i]?.name ?? `File ${i + 1}`;
        if (result.status === 'fulfilled') {
          const r = result.value;
          const raw = r.downloadUrl || r.signedUrl;
          const sanitized = raw?.split(/\s/).join('') ?? '';
          if (sanitized) {
            urls.push(sanitized);
          } else {
            failures.push(`${label}: empty upload URL`);
          }
        } else {
          const reason = result.reason;
          let msg = 'Upload failed';
          if (reason instanceof Error) {
            msg = reason.message;
          } else if (reason && typeof reason === 'object') {
            const r = reason as { data?: { message?: string }; message?: string };
            msg = r.data?.message ?? r.message ?? msg;
          }
          failures.push(`${label}: ${msg}`);
        }
      });

      if (urls.length > 0 && props.uploadOnSelect === true) {
        props.handleFileSelect(urls);
      }

      if (failures.length > 0) {
        const preview = failures.slice(0, 2).join(' · ');
        const more = failures.length > 2 ? ` (+${failures.length - 2} more)` : '';
        showAlert({
          title: `${failures.length} of ${toUpload.length} failed: ${preview}${more}`,
          variant: 'danger',
        });
      }
    } catch (error: unknown) {
      const message =
        (error as { data?: { message?: string }; message?: string })?.data?.message ||
        (error instanceof Error ? error.message : 'Failed to upload file. Please try again.');
      showAlert({ title: message, variant: 'danger' });
    } finally {
      setIsUploading(false);
      resetInput();
    }
  };

  const deliverFiles = (files: FileList) => {
    const fileArray = Array.from(files);
    const subject = multiple ? fileArray : fileArray.slice(0, 1);
    const { accepted, rejected } = partitionFilesByAccept(subject, acceptTypes);

    if (rejected.length > 0) {
      const preview = rejected
        .map(f => f.name)
        .slice(0, 3)
        .join(', ');
      const more = rejected.length > 3 ? ` (+${rejected.length - 3} more)` : '';
      showAlert({
        title: `File type not allowed: ${preview}${more}`,
        variant: 'danger',
      });
    }

    if (accepted.length === 0) {
      resetInput();
      return;
    }

    const acceptedList = filesToFileList(accepted);

    if (props.uploadOnSelect === true) {
      void uploadFiles(acceptedList);
      return;
    }
    props.handleFileSelect(acceptedList);
    resetInput();
  };

  const [isDragActive, setIsDragActive] = useState<boolean>();

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    const files = e.dataTransfer.files;
    if (files?.length) {
      deliverFiles(files);
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files?.length) {
      deliverFiles(files);
    }
  };

  const isBusy = disabled || isUploading;

  useImperativeHandle(
    ref,
    () => ({
      openFilePicker: () => {
        if (!isBusy && inputRef.current) {
          inputRef.current.click();
        }
      },
    }),
    [isBusy],
  );

  const AcceptIcon = getAcceptDropZoneIcon(acceptTypes);

  const shellClassName = [styles.control_shell, className].filter(Boolean).join(' ');

  if (loading) {
    return (
      <div className={shellClassName}>
        <Skeleton variant="rounded" height="100%" className={styles.loading_skeleton} />
      </div>
    );
  }

  const rootClassName = [styles.container, className].filter(Boolean).join(' ');

  if (assetPreview?.url) {
    return (
      <div className={shellClassName}>
        <UnifiedCreativeAssetPreview {...assetPreview} />
      </div>
    );
  }

  return (
    <div className={shellClassName}>
      <label
        htmlFor={inputId}
        className={rootClassName}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        data-active={isDragActive}
        data-disabled={isBusy}
      >
        <input
          ref={inputRef}
          className={styles.hidden_input}
          multiple={multiple}
          type="file"
          id={inputId}
          disabled={isBusy}
          accept={acceptTypes}
          onChange={handleFile}
        />
        <AcceptIcon size={36} color={carterColors['brand-500']} />
        <div>
          <Typography variant="body-medium" color="#000">
            Click or drag file to this area to upload
          </Typography>
          {!!secondaryTitle && (
            <Typography variant="caption-regular" color={carterColors['text-500']}>
              {secondaryTitle}
            </Typography>
          )}
        </div>
      </label>
    </div>
  );
});

FilePickerDropzone.displayName = 'FilePickerDropzone';

export default FilePickerDropzone;
