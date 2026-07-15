import { PlatformSearchResult } from 'types';
import { Typography } from 'carter-dsl';
import { CloseIcon } from '@/lib/icons';
import styles from './global-search-panel-row.module.scss';

interface GlobalSearchPanelRowProps {
  item: PlatformSearchResult;
  onClick: (item: PlatformSearchResult) => void;
  onRemove?: (item: PlatformSearchResult) => void;
}

const GlobalSearchPanelRow: React.FC<GlobalSearchPanelRowProps> = ({ item, onClick, onRemove }) => {
  const handleRemove = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (onRemove) {
      onRemove(item);
    }
  };

  return (
    <li className={styles.row}>
      <button type="button" className={styles.row_button} onClick={() => onClick(item)}>
        <span className={styles.id_cell}>
          <Typography variant="label-default" className={styles.id_badge}>
            {item.fieldId}
          </Typography>
        </span>

        <Typography variant="body-strong" className={styles.title_cell} truncate>
          {item.name}
        </Typography>

        <Typography variant="body-strong" className={styles.entity_cell}>
          {item.entityName}
        </Typography>
      </button>

      {onRemove && (
        <button
          type="button"
          className={styles.remove_button}
          onClick={handleRemove}
          aria-label={`Remove ${item.name} from recently searched`}
        >
          <CloseIcon size={20} aria-hidden />
        </button>
      )}
    </li>
  );
};

export default GlobalSearchPanelRow;
