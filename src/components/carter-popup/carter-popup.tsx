import React from 'react';

import { Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';

import {
  PopupActionsContainer,
  PopupInfoContainer,
  PopupContainer,
  PopupContentContainer,
  PopupTitleContainer,
  PopupBodyContainer,
  PopupConfirmButton,
  PopupRejectButton,
} from './carter-popup.component';
import { CarterPopupProps } from './carter-popup.types';

const CarterPopup: React.FC<CarterPopupProps> = props => {
  const { title, icon, description, body, rejectButtonProps = {}, confirmButtonProps = {}, onClose } = props;

  const IconComponent = icon || (icon !== null ? icon : null);

  const handleCloseClick = (e: React.MouseEvent) => {
    if (onClose) {
      onClose(e);
    } else {
      rejectButtonProps?.onClick?.(e as any);
    }
  };

  return (
    <PopupContainer>
      <PopupInfoContainer>
        <PopupContentContainer>
          <PopupTitleContainer>
            <>
              {IconComponent && <IconComponent />}
              <Typography variant="subtitle-semibold" color={'#181D27'}>
                {title}
              </Typography>
            </>
            <CloseIcon size={14} onClick={handleCloseClick} />
          </PopupTitleContainer>
          <PopupBodyContainer>
            {body ? body : <Typography variant="body-regular">{description}</Typography>}
          </PopupBodyContainer>
        </PopupContentContainer>
      </PopupInfoContainer>
      <PopupActionsContainer>
        <PopupRejectButton
          {...rejectButtonProps}
          label={rejectButtonProps.label || 'Discard'}
          variant="text-only"
          size="small"
        />
        <PopupConfirmButton {...confirmButtonProps} label={confirmButtonProps.label || 'Confirm'} size="small" />
      </PopupActionsContainer>
    </PopupContainer>
  );
};

export default CarterPopup;
