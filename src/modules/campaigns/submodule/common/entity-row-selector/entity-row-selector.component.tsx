import { Chip, StatusChip, Typography } from 'shyftlabs-dsl';
import { Maybe, StatusType } from 'types';
import { ChevronRightIcon } from '@/lib/icons';
import CheckBox from '@/components/checkbox/checkbox.component';
import styles from './entity-row-selector.module.scss';

type TEntityRowSelector = {
  hideCheckbox?: boolean;
  checked?: boolean;
  entity: string;
  isActive?: boolean;
  disabled?: boolean;
  status?: { status?: Maybe<StatusType>; isLive?: Maybe<boolean> };
  inclusionLabel?: string;
  onExpandClick?: () => void;
  onCheckChange?: (checked?: boolean) => void;
};

const EntityRowSelector: React.FC<TEntityRowSelector> = props => {
  const { checked, entity, disabled, isActive, status, inclusionLabel, hideCheckbox = false, onExpandClick, onCheckChange } = props;
  return (
    <button className={styles.container} data-disabled={disabled} data-active={isActive} onClick={onExpandClick}>
      <div className={styles.info_container}>
        {!hideCheckbox && (
          <CheckBox
            checked={!!checked}
            className={styles.checkbox_style}
            checkboxProps={{
              disabled,
              className: styles.checkbox,
              onClick: e => e.stopPropagation(),
            }}
            onChange={({ target }) => {
              if (onCheckChange) {
                onCheckChange(target.checked);
              }
            }}
          />
        )}
        {/* TODO: Add Fix in DSL to make trim length dynamic */}
        <Typography trimLength={onExpandClick ? 25 : 30} variant="body-medium">
          {entity}
        </Typography>
        {inclusionLabel ? <Chip label={inclusionLabel} /> : null}
      </div>
      {!!status?.status && (
        <StatusChip label={status.status} {...(status.isLive !== undefined && { isLive: !!status.isLive })} />
      )}
      {onExpandClick && (
        <div className={styles.expand_button}>
          <ChevronRightIcon size={18} />
        </div>
      )}
    </button>
  );
};

export default EntityRowSelector;
