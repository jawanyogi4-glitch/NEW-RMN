import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { closeCarterDialog } from '@/redux/actions';
import type { IRootState } from '@/redux/reducers';
import type { CarterDialogState } from './carter-dialog.types';
import CarterDialog from './carter-dialog.component';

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

  const { Content, contentProps, instanceId, ...dialogProps } = rendered;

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
      {Content ? <Content {...(contentProps ?? {})} /> : null}
    </CarterDialog>
  );
};

export default CarterDialogContainer;
