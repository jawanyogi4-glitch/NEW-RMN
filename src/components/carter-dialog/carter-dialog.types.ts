import type { ComponentType, ReactNode } from 'react';
import type { ButtonProps, DialogVariant, DialogWidth } from 'carter-dsl';

export type DialogAction = ButtonProps & {
  id: string;
};

type CarterDialogBase = {
  title: ReactNode;
  description?: ReactNode;
  variant?: DialogVariant;
  width?: DialogWidth;
  icon?: ReactNode;
  showCloseButton?: boolean;
  actions?: DialogAction[];
  /** When false, action clicks do not auto-close. Default true. */
  closeOnAction?: boolean;
  /** Set by showCarterDialog to remount action state per open. */
  instanceId?: number;
};

export type ShowCarterDialogPayload<P extends object = Record<string, never>> = CarterDialogBase & {
  Content?: ComponentType<P>;
  contentProps?: P;
};

/** Erased form stored in Redux (props type unknown at store boundary). */
export type CarterDialogState = ShowCarterDialogPayload<object>;

/** Controlled / declarative Carter dialog (MUI Dialog replacement). */
export type CarterDialogProps = CarterDialogBase & {
  open: boolean;
  onClose: () => void;
  /** Called after the exit animation finishes (useful when parent unmounts on close). */
  onExited?: () => void;
  children?: ReactNode;
  blockCloseOnBackdropClick?: boolean;
};
