import { TextArea } from 'carter-dsl';

type DeclineDescFundRequestContentProps = {
  comment?: string | null;
};

export const DeclineDescFundRequestContent = ({ comment }: DeclineDescFundRequestContentProps) => {
  return (
    <TextArea
      label={{ label: 'The following reasons were provided and was sent to the Advertiser:' }}
      rows={5}
      disabled
      value={comment ?? 'No Reasons Provided'}
    />
  );
};
