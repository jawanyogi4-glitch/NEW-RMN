import styled from '@emotion/styled';
import { Button, carterColors } from 'shyftlabs-dsl';

export const PopupContainer = styled.div({
  display: 'flex',
  flexDirection: 'column',
  gap: '24px',
  width: '544px',
});

export const PopupInfoContainer = styled.div({
  display: 'flex',
  gap: '16px',
});

export const PopupContentContainer = styled.div({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  gap: '4px',
});

export const PopupTitleContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
  minHeight: 28px;
  border-bottom: 2px solid ${carterColors['grey-200']};
  padding: 16px 24px;
  svg: {
    cursor: pointer;
  },
`;

export const PopupBodyContainer = styled.div`
  padding: 24px;
`;

export const PopupActionsContainer = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  padding: 12px 24px;
  border-top: 1px solid ${carterColors['grey-200']};
`;

export const PopupRejectButton = styled(Button)({
  color: carterColors['text-700'],
});

export const PopupConfirmButton = styled(Button)({
  borderRadius: '6px',
});
