import { useState } from 'react';
import styles from './expandable-list.module.scss';

interface ExpandableListProps {
  items: any[];
  formatItem: (item: any) => string;
  maxInitialItems?: number;
}

const ExpandableList = ({ items, formatItem, maxInitialItems = 1 }: ExpandableListProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (items.length === 0) return <span>-</span>;
  if (items.length <= maxInitialItems) {
    return <span>{items.map(formatItem).join(', ')}</span>;
  }

  const visibleItems = isExpanded ? items : items.slice(0, maxInitialItems);
  const hiddenCount = items.length - maxInitialItems;

  return (
    <div className={styles.container}>
      {visibleItems.map(formatItem).join(', ')}
      {!isExpanded && (
        <button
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
          onClick={e => {
            e.stopPropagation();
            setIsExpanded(false);
          }}
          className={styles.show_less_button}
        >
          Show Less
        </button>
      )}
    </div>
  );
};

export default ExpandableList;
