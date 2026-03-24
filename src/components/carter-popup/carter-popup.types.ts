import React from 'react';
import { ButtonProps } from 'shyftlabs-dsl';

export interface CarterPopupProps {
  title?: string;
  icon?: React.ElementType;
  description?: string | React.ReactNode;
  body?: React.JSX.Element;
  rejectButtonProps?: Omit<ButtonProps, 'variant'>;
  confirmButtonProps?: Omit<ButtonProps, 'variant'>;
  onClose?: (event: React.MouseEvent) => void;
}
