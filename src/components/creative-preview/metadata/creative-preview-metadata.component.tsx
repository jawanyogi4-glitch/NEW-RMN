import { useMemo } from 'react';
import useSWR from 'swr';
import { Tooltip, Typography } from 'shyftlabs-dsl';
import MediaService from '@/services/media/media.service';
import { CircularProgress } from '@/lib/material-ui';
import { CheckIcon, InfoIcon } from '@/lib/icons';
import { validateCreativeSize } from '../creative-preview.helper';
import styles from './creative-preview-metadata.module.scss';

type TCreativePreviewMetadata = {
  showMetadata?: boolean;
  content: string;
  creativeSize?: string;
};

const CreativePreviewMetadata: React.FC<TCreativePreviewMetadata> = props => {
  const { showMetadata, content, creativeSize } = props;
  const mediaService = useMemo(() => new MediaService(), []);

  const { isLoading: isLoadingFileMeta, data: mediaMetadata } = useSWR(
    { key: 'approval-image-meta', content, showMetadata },
    payload =>
      payload.content && payload.showMetadata ? mediaService.getImageDimensionFromURL(payload.content) : undefined,
  );

  const { dimensions, aspectRatio, calculatedRatio } = validateCreativeSize(creativeSize, mediaMetadata);

  if (!showMetadata) {
    return null;
  }

  if (isLoadingFileMeta) {
    return (
      <div className={styles.container}>
        <CircularProgress size="14px" />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.meta_container}>
        <div className={styles.meta_info}>
          <Typography variant="caption-regular">
            Dimensions: {mediaMetadata?.width} (w) x {mediaMetadata?.height} (h)
          </Typography>
          <Tooltip title="Dimensions of the uploaded image">
            <InfoIcon />
          </Tooltip>
        </div>
        <Tooltip title={dimensions.tooltip}>
          <div className={styles.meta_result} data-matched={dimensions.valid} data-dimensions>
            {dimensions.valid ? <CheckIcon /> : <InfoIcon />}
            <Typography variant="caption-medium">
              {dimensions.valid ? 'Dimensions Matched' : 'Dimensions Mismatch'}
            </Typography>
          </div>
        </Tooltip>
      </div>
      <div className={styles.meta_container}>
        <div className={styles.meta_info}>
          <Typography variant="caption-regular">Aspect Ratio: {calculatedRatio}</Typography>
          <Tooltip title="Aspect Ratio of uploaded image">
            <InfoIcon />
          </Tooltip>
        </div>
        <Tooltip title={aspectRatio.tooltip}>
          <div className={styles.meta_result} data-matched={aspectRatio.valid}>
            {aspectRatio.valid ? <CheckIcon /> : <InfoIcon />}
            <Typography variant="caption-medium">
              {aspectRatio.valid ? 'Aspect Ratio Matched' : 'Aspect Ratio Mismatch'}
            </Typography>
          </div>
        </Tooltip>
      </div>
    </div>
  );
};

export default CreativePreviewMetadata;
