import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { closeCarterDialog } from '@/redux/actions';
import type { IRootState } from '@/redux/reducers';
import type { CarterDialogState } from './carter-dialog.types';
import CarterDialog from './carter-dialog.component';
import CarterDialogContent from './carter-dialog-content.component';

const CarterDialogContainer = () => {
  const carterDialog = useSelector((state: IRootState) => state.common.carterDialog);
  const [rendered, setRendered] = useState<CarterDialogState | null>(carterDialog ?? null);

  useEffect(() => {
    if (carterDialog) {
      setRendered(carterDialog);
    }
  }, [carterDialog]);

  if (!rendered) {
    return null;
  }

  const { Content, contentProps, content, instanceId, ...dialogProps } = rendered;

  const body = Content ? (
    <Content {...(contentProps ?? {})} />
  ) : content != null ? (
    <CarterDialogContent>{content}</CarterDialogContent>
  ) : null;

  return (
    <CarterDialog
      key={instanceId}
      open={!!carterDialog}
      onClose={closeCarterDialog}
      onExited={() => {
        if (!carterDialog) {
          setRendered(null);
        }
      }}
      instanceId={instanceId}
      {...dialogProps}
    >
      {body}
    </CarterDialog>
  );
};

export default CarterDialogContainer;
