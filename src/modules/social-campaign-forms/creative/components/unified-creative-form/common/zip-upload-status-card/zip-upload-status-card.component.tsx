import React from 'react';
import { Button, Typography, carterColors } from 'shyftlabs-dsl';
import { FileCode2, Repeat } from 'lucide-react';
import styles from './zip-upload-status-card.module.scss';

type ZipUploadStatusCardProps = {
  status: 'success' | 'error';
  fileMeta: { name: string; size: number } | null;
  errorMessage?: string;
  onReplace: () => void;
};

const ZipUploadStatusCard: React.FC<ZipUploadStatusCardProps> = ({
  status,
  fileMeta,
  errorMessage = '',
  onReplace,
}) => {
  const isSuccess = status === 'success';

  const sizeLabel = fileMeta
    ? fileMeta.size >= 1024 * 1024
      ? `${(fileMeta.size / (1024 * 1024)).toFixed(1)} MB`
      : `${(fileMeta.size / 1024).toFixed(1)} KB`
    : '';

  return (
    <div className={styles.zip_status_container}>
      <div className={styles.zip_status_row}>
        <FileCode2 size={40} color={isSuccess ? carterColors['green-700'] : carterColors['red-700']} />
        <div className={styles.zip_status_info}>
          <Typography variant="body-medium" color={carterColors['text-1000']}>
            {fileMeta?.name}
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-500']}>
            {sizeLabel} | {isSuccess ? 'Validated' : errorMessage}
          </Typography>
        </div>
      </div>
      <Button
        icon={<Repeat />}
        iconPosition="left"
        className={styles.replace_zip_btn}
        label="Replace ZIP"
        size="small"
        variant="secondary"
        onClick={onReplace}
      />
    </div>
  );
};

export default ZipUploadStatusCard;
