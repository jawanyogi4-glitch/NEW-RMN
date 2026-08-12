import React from 'react';
import { CircleCheck } from 'lucide-react';
import { UnifiedEditConfirmDialog } from '@/modules/social-campaign-forms/common/unified-edit-confirm';

type PublishMediaPlanConfirmDialogProps = {
  open: boolean;
  onCancel: () => void;
  onPublish: () => void;
  isPublishing?: boolean;
};

const PublishMediaPlanConfirmDialog: React.FC<PublishMediaPlanConfirmDialogProps> = ({
  open,
  onCancel,
  onPublish,
  isPublishing,
}) => (
  <UnifiedEditConfirmDialog
    open={open}
    icon={<CircleCheck size={20} />}
    title="Publish these changes?"
    description="These changes will go live on your channels now. Unselected changes stay pending."
    variant="neutral"
    onCancel={onCancel}
    onConfirm={onPublish}
    confirmLabel="Publish"
    cancelLabel="Cancel"
    isConfirming={isPublishing}
    width="md"
  />
);

export default PublishMediaPlanConfirmDialog;
