import { useState } from 'react';
import { Typography, carterColors } from 'carter-dsl';
import styles from './expandable-list.module.scss';

interface ExpandableListProps {
  items: any[];
  formatItem: (item: any) => string;
  maxInitialItems?: number;
}

const ExpandableList = ({ items, formatItem, maxInitialItems = 1 }: ExpandableListProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (items.length === 0) {
    return (
      <Typography variant="label-default" color={carterColors['text-primary']}>
        -
      </Typography>
    );
  }

  if (items.length <= maxInitialItems) {
    return (
      <Typography variant="label-default" color={carterColors['text-primary']}>
        {items.map(formatItem).join(', ')}
      </Typography>
    );
  }

  const visibleItems = isExpanded ? items : items.slice(0, maxInitialItems);
  const hiddenCount = items.length - maxInitialItems;

  return (
    <span className={styles.container}>
      <Typography variant="label-default" color={carterColors['text-primary']}>
        {visibleItems.map(formatItem).join(', ')}
      </Typography>
      {!isExpanded && (
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            setIsExpanded(true);
          }}
          className={styles.more_button}
        >
          + {hiddenCount} More
        </button>
      )}
      {isExpanded && items.length > maxInitialItems && (
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            setIsExpanded(false);
          }}
          className={styles.show_less_button}
        >
          Show Less
        </button>
      )}
    </span>
  );
};

export default ExpandableList;
