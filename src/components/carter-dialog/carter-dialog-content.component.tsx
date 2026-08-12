import type { ReactNode } from 'react';
import { Typography, carterColors } from 'carter-dsl';

type CarterDialogContentProps = {
  children: ReactNode;
};

/** Default body for simple confirmation dialogs — avoids one-off Typography wrappers. */
const CarterDialogContent = ({ children }: CarterDialogContentProps) => {
  if (typeof children === 'string' || typeof children === 'number') {
    return (
      <Typography variant="body-default" color={carterColors['text-secondary']}>
        {children}
      </Typography>
    );
  }

  return <>{children}</>;
};

export default CarterDialogContent;
