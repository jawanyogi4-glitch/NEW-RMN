import React from 'react';
import { Typography, carterColors, Button } from 'shyftlabs-dsl';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import { TemplatePreviewItem } from '../helpers/template-preview.helper';
import styles from '../styles/template-preview-modal.module.scss';

interface TemplatePreviewModalProps {
  open: boolean;
  onClose: () => void;
  onApply?: (previewItems: TemplatePreviewItem[]) => Promise<void>;
  previewItems: TemplatePreviewItem[];
  isLoading?: boolean;
  isUploading?: boolean;
  uploadProgress?: { current: number; total: number };
}

const TemplatePreviewModal: React.FC<TemplatePreviewModalProps> = ({
  open,
  onClose,
  onApply,
  previewItems,
  isLoading = false,
  isUploading = false,
  uploadProgress,
}) => {
  const handleApply = async () => {
    if (onApply && previewItems.length > 0) {
      try {
        await onApply(previewItems);
        // Close modal only after successful upload and form submission
        onClose();
      } catch (error) {
        console.error('Error applying preview:', error);
        // Don't close modal on error so user can retry or see the error
        // Consider adding a toast/notification here for better UX
      }
    }
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
    >
      <DialogTitle>Preview all Placements</DialogTitle>
      <DialogContent>
        <div className={styles.container}>
        {isLoading ? (
          <div className={styles.loading}>
            <Typography variant="body-regular" color={carterColors['text-500']}>
              Processing templates and generating previews...
            </Typography>
          </div>
        ) : isUploading ? (
          <div className={styles.loading}>
            <Typography variant="body-regular" color={carterColors['text-500']}>
              Saving Images... {uploadProgress ? `${uploadProgress.current} of ${uploadProgress.total}` : ''}
            </Typography>
          </div>
        ) : previewItems.length === 0 ? (
          <div className={styles.empty}>
            <Typography variant="body-regular" color={carterColors['text-500']}>
              No placements with templates to preview
            </Typography>
          </div>
        ) : (
          <div className={styles.previewGrid}>
            {previewItems.map((item) => (
              <div key={item.placementId} className={styles.previewItem}>
                <div className={styles.previewImageContainer}>
                  <img
                    src={item.imageUrl}
                    alt={`Preview for ${item.placementName}`}
                    className={styles.previewImage}
                  />
                </div>
                <div className={styles.previewInfo}>
                  <div className={styles.placementName}>
                    <Typography variant="body-semibold">
                      {item.placementName}
                    </Typography>
                  </div>
                  <Typography variant="caption-regular" color={carterColors['text-500']}>
                    Aspect Ratio: {item.aspectRatio}
                  </Typography>
                  {item.templateName && (
                    <Typography variant="caption-regular" color={carterColors['text-500']}>
                      Template: {item.templateName}
                    </Typography>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        </div>
      </DialogContent>
      <DialogActions>
        <Button label="Cancel" variant="secondary" onClick={onClose} disabled={isUploading} />
        {onApply && previewItems.length > 0 && !isLoading && (
          <Button label="Submit Changes" variant="primary" onClick={handleApply} disabled={isUploading} />
        )}
      </DialogActions>
    </Dialog>
  );
};

export default TemplatePreviewModal;
