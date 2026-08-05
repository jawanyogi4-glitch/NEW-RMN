import { useRef } from 'react';
import { TextArea } from 'carter-dsl';
import { useDialogActions } from '@/components/carter-dialog';

export const DECLINE_ACTION_ID = 'decline-fund-request';

type DeclineFundRequestContentProps = {
  onDecline: (reason?: string) => void;
};

export const DeclineFundRequestContent = ({ onDecline }: DeclineFundRequestContentProps) => {
  const { updateAction } = useDialogActions();
  const reasonRef = useRef('');

  return (
    <TextArea
      label={{ label: 'Please provide reasons for the decline, it will be sent to the Wallet Owner' }}
      rows={5}
      onChange={({ target }) => {
        reasonRef.current = target.value;
        updateAction(DECLINE_ACTION_ID, {
          disabled: !target.value.trim(),
          onClick: () => onDecline(reasonRef.current),
        });
      }}
    />
  );
};
