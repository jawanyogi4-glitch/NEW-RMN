import type { ComponentType, ReactNode } from 'react';
import type { ButtonProps, DialogVariant, DialogWidth } from 'carter-dsl';

export type DialogAction = ButtonProps & {
  id: string;
  testId?: string;
};

type CarterDialogBase = {
  title: ReactNode;
  testId?: string;
  description?: ReactNode;
  /**
   * Simple body content (string/node). Prefer this over one-off Typography Content components.
   * Ignored when `Content` is provided.
   */
  content?: ReactNode;
  variant?: DialogVariant;
  width?: DialogWidth;
  icon?: ReactNode;
  showCloseButton?: boolean;
  actions?: DialogAction[];
  /** When false, action clicks do not auto-close. Default true. */
  closeOnAction?: boolean;
  /** Set by showCarterDialog to remount action state per open. */
  instanceId?: number;
  /** Applied to the carter-dsl dialog root element. */
  className?: string;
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
  /** Rendered inside DialogActionsProvider but outside the DSL dialog body (e.g. action sync hooks). */
  actionSync?: ReactNode;
  children?: ReactNode;
  /** Hide carter-dsl body slot (and its default padding) when the dialog has no body content. */
  hideBody?: boolean;
  blockCloseOnBackdropClick?: boolean;
};
