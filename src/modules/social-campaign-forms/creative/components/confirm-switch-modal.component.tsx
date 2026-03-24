import React from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import { Typography, Button, carterColors } from 'shyftlabs-dsl';

type ConfirmSwitchModalProps = {
  open: boolean;
  title?: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

const ConfirmSwitchModal: React.FC<ConfirmSwitchModalProps> = ({
  open,
  title = 'Confirm Switch',
  description,
  confirmLabel = 'Continue',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}) => {
  return (
    <Dialog open={open} onClose={onCancel} maxWidth="sm" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Typography variant="body-regular" color={carterColors['text-500']}>
          {description}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button label={cancelLabel} variant="secondary" onClick={onCancel} />
        <Button label={confirmLabel} variant="primary" onClick={onConfirm} />
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmSwitchModal;
