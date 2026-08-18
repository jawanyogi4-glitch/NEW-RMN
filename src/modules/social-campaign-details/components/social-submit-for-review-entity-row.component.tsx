import { Badge, Checkbox, Typography, carterColors } from 'carter-dsl';
import { ChevronRightIcon } from '@/lib/icons';
import styles from '../styles/social-submit-for-review-entity-row.module.scss';

type SocialSubmitForReviewEntityRowProps = {
  checked?: boolean;
  entity: string;
  isActive?: boolean;
  disabled?: boolean;
  inclusionLabel?: string;
  onExpandClick?: () => void;
  onCheckChange?: (checked?: boolean) => void;
};

const SocialSubmitForReviewEntityRow: React.FC<SocialSubmitForReviewEntityRowProps> = props => {
  const { checked, entity, disabled, isActive, inclusionLabel, onExpandClick, onCheckChange } = props;

  return (
    <button
      type="button"
      className={styles.container}
      data-disabled={disabled}
      data-active={isActive}
      onClick={onExpandClick}
    >
      <div className={styles.info_container}>
        <Checkbox
          checked={!!checked}
          disabled={disabled}
          onCheckedChange={value => onCheckChange?.(Boolean(value))}
          onClick={e => e.stopPropagation()}
        />
        <Typography length={onExpandClick ? 25 : 30} variant="body-medium" color={carterColors['text-primary']}>
          {entity}
        </Typography>
        {inclusionLabel ? (
          <Badge status="information" emphasis="subtle" size="small">
            {inclusionLabel}
          </Badge>
        ) : null}
      </div>
      {onExpandClick && (
        <div className={styles.expand_button}>
          <ChevronRightIcon size={18} />
        </div>
      )}
    </button>
  );
};

export default SocialSubmitForReviewEntityRow;
