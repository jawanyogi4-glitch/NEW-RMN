import React from 'react';
import { CircleCheck } from 'lucide-react';
import { UnifiedEditConfirmDialog } from '@/modules/social-campaign-forms/common/unified-edit-confirm';

type RepublishMediaPlanConfirmDialogProps = {
  open: boolean;
  onCancel: () => void;
  onContinue: () => void;
};

const RepublishMediaPlanConfirmDialog: React.FC<RepublishMediaPlanConfirmDialogProps> = ({
  open,
  onCancel,
  onContinue,
}) => (
  <UnifiedEditConfirmDialog
    open={open}
    icon={<CircleCheck size={20} />}
    title="Choose Media Plan Action"
    description="You have an existing media plan. Would you like to create a new one or edit the current plan?"
    variant="neutral"
    onCancel={onCancel}
    onConfirm={onContinue}
    confirmLabel="Create new plan"
    cancelLabel="Edit current plan"
    width="md"
  />
);

export default RepublishMediaPlanConfirmDialog;
