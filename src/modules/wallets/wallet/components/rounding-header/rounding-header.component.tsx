import { PropsWithChildren, type FC } from 'react';
import { Typography } from 'carter-dsl';
import { Tooltip } from 'shyftlabs-dsl';
import { InfoIcon } from '@/lib/icons';
import { NUMERIC_ROUNDING_TWO_TOOLTIP } from '@/common/constants';
import styles from './rounding-header.module.scss';

interface IRoundingHeader {
  title?: string;
}

const RoundingHeader: FC<PropsWithChildren<IRoundingHeader>> = ({ title = NUMERIC_ROUNDING_TWO_TOOLTIP, children }) => {
  return (
    <span className={styles.root}>
      <Typography as="span" variant="body-strong" className={styles.label}>
        {children}
      </Typography>
      <Tooltip title={title}>
        <button type="button" className={styles.info_button} aria-label={title}>
          <InfoIcon size={16} className={styles.info_icon} />
        </button>
      </Tooltip>
    </span>
  );
};

export default RoundingHeader;
