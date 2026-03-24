import { Button, carterColors, CarterTextArea, Typography } from 'shyftlabs-dsl';
import { useState } from 'react';
import DOMPurify from 'dompurify';
import { AutoFillFeedbackInput } from 'types';
import { ThumbsDown, ThumbsUp } from '@/lib/icons';
import { BOOLEAN_ENUM } from '@/common/constants';
import styles from './autofill-feedback.module.scss';

interface IAutoFillFeedback {
  handleSubmit: (feedback: Omit<AutoFillFeedbackInput, 'productIds'>) => void;
}

const AutoFillFeedback: React.FC<IAutoFillFeedback> = props => {
  const { handleSubmit } = props;
  const [feedbackStatus, setFeedbackStatus] = useState<string>();
  const [comment, setComment] = useState<string>('');

  const handleFeedbackSubmit = () => {
    handleSubmit({
      isLiked: feedbackStatus === BOOLEAN_ENUM.YES,
      ...(!!comment && { comment: DOMPurify.sanitize(comment) }),
    });
  };

  return (
    <div className={styles.container}>
      <Typography color={carterColors['text-900']} variant="body-large-semibold">
        AutoFill Feedback
      </Typography>
      <div className={styles.body_container}>
        <div className={styles.field_wrapper}>
          <Typography color={carterColors['text-800']} fontWeight="Semibold">
            Did you find the response satisfactory?*
          </Typography>
          <div className={styles.feedback_group}>
            <Button
              icon={<ThumbsUp />}
              variant="text-only"
              data-active={feedbackStatus === BOOLEAN_ENUM.YES}
              className={styles.positive_btn}
              onClick={() => setFeedbackStatus(BOOLEAN_ENUM.YES)}
            />
            <Button
              icon={<ThumbsDown />}
              variant="text-only"
              data-active={feedbackStatus === BOOLEAN_ENUM.NO}
              className={styles.negative_btn}
              onClick={() => setFeedbackStatus(BOOLEAN_ENUM.NO)}
            />
          </div>
        </div>
        <div className={styles.field_wrapper}>
          <Typography color={carterColors['text-800']} fontWeight="Semibold">
            Anything we can do better?
          </Typography>
          <CarterTextArea
            resize="none"
            placeholder="(Optional)"
            className={styles.text_area}
            onChange={({ target }) => setComment(target.value)}
          />
        </div>
        <Button
          label="Send Feedback"
          size="small"
          className={styles.submit_button}
          onClick={handleFeedbackSubmit}
          disabled={feedbackStatus === undefined}
        />
      </div>
    </div>
  );
};

export default AutoFillFeedback;
