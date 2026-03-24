import { CarterDialog } from 'shyftlabs-dsl';
import { useSelector } from 'react-redux';
import { Dialog } from '@/lib/material-ui';
import { IRootState } from '@/redux/reducers';
import { closeDialog } from '@/redux/actions';

const RMNDialog = () => {
  const { dialog } = useSelector((state: IRootState) => state.common);
  return (
    <Dialog open={!!dialog} sx={{ zIndex: 9999 }} onClose={closeDialog}>
      <CarterDialog
        {...(dialog ?? {})}
        confirmButtonProps={{
          ...dialog?.confirmButtonProps,
          onClick: event => {
            dialog?.confirmButtonProps?.onClick?.(event);
            closeDialog();
          },
        }}
        rejectButtonProps={{
          ...dialog?.rejectButtonProps,
          onClick: event => {
            dialog?.rejectButtonProps?.onClick?.(event);
            closeDialog();
          },
        }}
      />
    </Dialog>
  );
};

export default RMNDialog;
