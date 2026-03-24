import { carterColors, Typography } from 'shyftlabs-dsl';
import { CloseIcon, FileIcon } from '@/lib/icons';
import { AttachmentFile } from '@/modules/chat-agent/helper/chat-attachment.helper';
import styles from './attachment-preview.module.scss';

interface AttachmentPreviewProps {
  attachment: AttachmentFile;
  onRemove: () => void;
  disabled?: boolean;
}

const AttachmentPreview: React.FC<AttachmentPreviewProps> = ({ attachment, onRemove, disabled }) => {
  const isImage = attachment.type === 'image';
  const isExcelFile = attachment.type === 'csv' || attachment.type === 'xlsx';

  return (
    <div className={styles.preview_container} data-disabled={disabled}>
      <div className={styles.preview_content}>
        {isImage && attachment.previewUrl ? (
          <div className={styles.image_preview}>
            <img src={attachment.previewUrl} alt={attachment.name} />
          </div>
        ) : null}

        {isExcelFile ? (
          <div className={styles.file_icon}>
            <FileIcon size={20} />
          </div>
        ) : null}

        <div className={styles.file_info}>
          <Typography variant="body-medium" color={carterColors['grey-900']}>
            {attachment.name}
          </Typography>
        </div>
      </div>

      <button
        type="button"
        className={styles.remove_button}
        onClick={onRemove}
        disabled={disabled}
        aria-label="Remove attachment"
      >
        <CloseIcon size={16} />
      </button>
    </div>
  );
};

export default AttachmentPreview;
