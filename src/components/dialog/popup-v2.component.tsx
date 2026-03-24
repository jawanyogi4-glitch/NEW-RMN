import { useSelector } from 'react-redux';
import { Dialog } from '@/lib/material-ui';
import { IRootState } from '@/redux/reducers';
import { closePopup } from '@/redux/actions';
import CarterPopup from '../carter-popup/carter-popup';

const RMNPopup = () => {
  const { popup } = useSelector((state: IRootState) => state.common);
  return (
    <Dialog open={!!popup} sx={{ zIndex: 9999 }} onClose={closePopup}>
      <CarterPopup
        {...(popup ?? {})}
        confirmButtonProps={{
          ...popup?.confirmButtonProps,
          onClick: event => {
            popup?.confirmButtonProps?.onClick?.(event);
            closePopup();
          },
        }}
        rejectButtonProps={{
          ...popup?.rejectButtonProps,
          onClick: event => {
            popup?.rejectButtonProps?.onClick?.(event);
            closePopup();
          },
        }}
      />
    </Dialog>
  );
};

export default RMNPopup;
