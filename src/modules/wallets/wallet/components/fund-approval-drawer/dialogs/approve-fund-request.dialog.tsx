import { Checkbox } from 'carter-dsl';
import { useDialogActions } from '@/components/carter-dialog';
import { numericHelper } from '@/common/helpers';

export const APPROVE_ACTION_ID = 'approve-fund-request';

type ApproveFundRequestContentProps = {
  pendingBalance?: string | number | null;
};

export const ApproveFundRequestContent = ({ pendingBalance }: ApproveFundRequestContentProps) => {
  const { updateAction } = useDialogActions();

  return (
    <Checkbox
      label={`I Confirm the amount adding is ${numericHelper(pendingBalance ?? '', {
        append: '$',
        trimTo: 5,
      })}`}
      onCheckedChange={checked => {
        updateAction(APPROVE_ACTION_ID, { disabled: !checked });
      }}
    />
  );
};
