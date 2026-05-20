import type { FC } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { CloseIcon, FileIcon } from '@/lib/icons';
import styles from './unified-creative-other-file-preview.module.scss';

export interface UnifiedCreativeOtherFilePreviewProps {
  fileName: string;
  onClear?: () => void;
}

const UnifiedCreativeOtherFilePreview: FC<UnifiedCreativeOtherFilePreviewProps> = ({ fileName, onClear }) => {
  const label = fileName.trim() || 'File';

  return (
    <div className={styles.other_file_preview}>
      <div className={styles.other_file_preview_card}>
        <div className={styles.other_file_preview_icon_wrap}>
          <FileIcon size={32} color={carterColors['text-800']} />
        </div>
        <div className={styles.other_file_preview_main}>
          <div className={styles.other_file_preview_title_row}>
            <Typography trimLength={40} variant="caption-semibold" color={carterColors['text-900']} lineHeight="16px">
              {label}
            </Typography>
          </div>
        </div>
        {typeof onClear === 'function' ? (
          <button
            type="button"
            className={styles.other_file_preview_dismiss_btn}
            onClick={onClear}
            aria-label="Remove file"
          >
            <CloseIcon size={12} color={carterColors['text-800']} />
          </button>
        ) : null}
      </div>
    </div>
  );
};

export default UnifiedCreativeOtherFilePreview;
