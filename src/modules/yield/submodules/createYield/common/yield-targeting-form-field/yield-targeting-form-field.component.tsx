import { PropsWithChildren, useEffect, useState } from 'react';
import { Button, Typography } from 'shyftlabs-dsl';
import { CloseIcon, PlusIcon } from '@/lib/icons';
import styles from './yield-targeting-form-field.module.scss';

interface IYieldTargetingFormField {
  title: string;
  defaultOpen?: boolean;
  onClose?: () => void;
  actionable?: boolean;
}

const YieldTargetingFormField: React.FC<PropsWithChildren<IYieldTargetingFormField>> = props => {
  const { title, children, defaultOpen = false, actionable = true, onClose } = props;
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultOpen);

  useEffect(() => {
    if (defaultOpen && !isExpanded) {
      setIsExpanded(defaultOpen);
    }
  }, [defaultOpen]);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography>{title}</Typography>
        {actionable && (
          <Button
            variant={isExpanded ? 'danger' : 'text-only'}
            icon={isExpanded ? <CloseIcon /> : <PlusIcon />}
            size="small"
            iconPosition="left"
            label={isExpanded ? 'Remove Targeting' : 'Add Targeting'}
            onClick={() => {
              if (isExpanded && onClose) {
                onClose();
              }
              setIsExpanded(prev => !prev);
            }}
          />
        )}
      </div>
      {isExpanded && <div className={styles.body_container}>{children}</div>}
    </div>
  );
};

export default YieldTargetingFormField;
