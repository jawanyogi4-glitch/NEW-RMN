import { carterColors, Typography } from 'shyftlabs-dsl';
import { Tooltip } from '@/lib/material-ui';
import styles from './preview-overflow-label-list.module.scss';

export type PreviewOverflowLabelListProps<T = string> = {
  items: readonly T[];
  previewMax?: number;
  getItemLabel?: (item: T) => string;
  separator?: string;
  className?: string;
};

function toLabels<T>(items: readonly T[], getItemLabel?: (item: T) => string): string[] {
  if (getItemLabel) {
    return items.map(getItemLabel);
  }
  return items as unknown as string[];
}

const PreviewOverflowLabelList = <T,>(props: Readonly<PreviewOverflowLabelListProps<T>>) => {
  const { items, previewMax = 3, getItemLabel, separator = ', ', className } = props;
  const labels = toLabels(items, getItemLabel);

  if (labels.length === 0) {
    return null;
  }

  const overflow = labels.length - previewMax;

  if (overflow <= 0) {
    return (
      <Typography variant="caption-regular" color={carterColors['text-400']}>
        {labels.join(separator)}
      </Typography>
    );
  }

  const visible = labels.slice(0, previewMax);
  const rest = labels.slice(previewMax);

  return (
    <div className={[styles.row, className].filter(Boolean).join(' ')}>
      <Typography variant="caption-regular" color={carterColors['text-400']}>
        {visible.join(separator)}
      </Typography>
      <Tooltip
        classes={{ tooltip: styles.tooltip_popper }}
        title={
          <div className={styles.tooltip_panel}>
            {rest.map((label, index) => (
              <Typography variant="caption-regular" key={`${label}-${index}`}>
                {label}
              </Typography>
            ))}
          </div>
        }
      >
        <div className={styles.more_chip}>{`+ ${rest.length}`}</div>
      </Tooltip>
    </div>
  );
};

export default PreviewOverflowLabelList;
