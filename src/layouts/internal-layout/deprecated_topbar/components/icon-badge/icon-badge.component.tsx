import { Badge, Tooltip } from 'shyftlabs-dsl';
import React, { PropsWithChildren, ReactNode } from 'react';
import { BadgesProps } from 'shyftlabs-dsl/dist/types/components/badge';
import { numericHelper } from '@/common/helpers';
import styles from './icon-badge.module.scss';

interface IIconBadge {
  tooltip?: ReactNode;
  onClick?: () => void;
  testId?: string;
  count?: number;
  badgeProps?: BadgesProps;
  buttonProps?: React.CSSProperties;
}

const IconBadge: React.FC<PropsWithChildren<IIconBadge>> = props => {
  const { badgeProps = {}, buttonProps = {}, count = 0, tooltip, testId, children, onClick } = props;
  return (
    <Tooltip title={tooltip}>
      <div className={styles.container}>
        <button className={styles.button} style={{ ...buttonProps }} onClick={onClick} data-testid={testId}>
          {children}
        </button>
        {count > 0 && (
          <div className={styles.badge}>
            <Badge variant="secondary" label={numericHelper(count, { trimTo: 0, shorten: true })} {...badgeProps} />
          </div>
        )}
      </div>
    </Tooltip>
  );
};

export default IconBadge;
