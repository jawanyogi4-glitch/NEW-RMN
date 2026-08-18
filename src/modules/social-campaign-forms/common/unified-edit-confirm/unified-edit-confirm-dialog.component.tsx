import React, { useEffect, useMemo } from 'react';
import type { DialogVariant, DialogWidth } from 'carter-dsl';
import { CarterDialog, useDialogActions } from '@/components/carter-dialog';

const CANCEL_ACTION_ID = 'unified-edit-confirm-cancel';
const CONFIRM_ACTION_ID = 'unified-edit-confirm-submit';

type UnifiedEditConfirmDialogProps = {
  open: boolean;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  variant?: DialogVariant;
  children?: React.ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmDisabled?: boolean;
  /** Maps to carter-dsl Button `color="negative"` when danger. */
  confirmVariant?: 'primary' | 'danger';
  width?: DialogWidth;
  isConfirming?: boolean;
  className?: string;
};

type ActionSyncProps = Pick<
  UnifiedEditConfirmDialogProps,
  | 'onCancel'
  | 'onConfirm'
  | 'confirmLabel'
  | 'cancelLabel'
  | 'confirmDisabled'
  | 'confirmVariant'
  | 'isConfirming'
>;

/** Keeps footer actions in sync — CarterDialog only seeds actions on mount. */
const DialogActionSync: React.FC<ActionSyncProps> = ({
  onCancel,
  onConfirm,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmDisabled = false,
  confirmVariant = 'primary',
  isConfirming = false,
}) => {
  const { updateAction } = useDialogActions();

  useEffect(() => {
    updateAction(CANCEL_ACTION_ID, {
      children: cancelLabel,
      disabled: isConfirming,
      onClick: onCancel,
    });
    updateAction(CONFIRM_ACTION_ID, {
      children: confirmLabel,
      disabled: confirmDisabled || isConfirming,
      loading: isConfirming,
      color: confirmVariant === 'danger' ? 'negative' : 'primary',
      onClick: onConfirm,
    });
  }, [
    updateAction,
    onCancel,
    onConfirm,
    confirmLabel,
    cancelLabel,
    confirmDisabled,
    confirmVariant,
    isConfirming,
  ]);

  return null;
};

const UnifiedEditConfirmDialog: React.FC<UnifiedEditConfirmDialogProps> = ({
  open,
  title,
  description,
  icon,
  variant,
  children,
  onCancel,
  onConfirm,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmDisabled = false,
  confirmVariant = 'primary',
  width = 'md',
  isConfirming = false,
  className,
}) => {
  const actions = useMemo(
    () => [
      {
        id: CANCEL_ACTION_ID,
        children: cancelLabel,
        variant: 'secondary' as const,
        onClick: onCancel,
      },
      {
        id: CONFIRM_ACTION_ID,
        children: confirmLabel,
        variant: 'primary' as const,
        color: (confirmVariant === 'danger' ? 'negative' : 'primary') as 'negative' | 'primary',
        disabled: confirmDisabled || isConfirming,
        onClick: onConfirm,
      },
    ],
    [cancelLabel, confirmLabel, confirmDisabled, confirmVariant, isConfirming, onCancel, onConfirm],
  );

  return (
    <CarterDialog
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      icon={icon}
      variant={variant}
      width={width}
      showCloseButton={!isConfirming}
      closeOnAction={false}
      blockCloseOnBackdropClick={isConfirming}
      // Remount action state each open so disabled/labels reset cleanly.
      instanceId={open ? 1 : 0}
      className={className}
      actions={actions}
      actionSync={
        <DialogActionSync
          onCancel={onCancel}
          onConfirm={onConfirm}
          confirmLabel={confirmLabel}
          cancelLabel={cancelLabel}
          confirmDisabled={confirmDisabled}
          confirmVariant={confirmVariant}
          isConfirming={isConfirming}
        />
      }
    >
      {children}
    </CarterDialog>
  );
};

export default UnifiedEditConfirmDialog;
