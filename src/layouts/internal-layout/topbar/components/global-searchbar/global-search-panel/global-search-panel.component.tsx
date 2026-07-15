import { Typography } from 'carter-dsl';
import { useCallback, useMemo, useRef } from 'react';
import { toTitleCase } from '@/common/helpers';
import { CircularProgress } from '@/lib/material-ui';
import GlobalSearchPanelRow from '../global-search-panel-row/global-search-panel-row.component';
import useGlobalSearchPanel from './global-search-panel.hook';
import styles from './global-search-panel.module.scss';

interface GlobalSearchPanelProps {
  searchText?: string;
  onClose?: () => void;
}

const GlobalSearchPanel: React.FC<GlobalSearchPanelProps> = props => {
  const { onClose, searchText = '' } = props;
  const {
    searchEntities,
    local: { results },
    actions: { handleItemClick, handleRemoveItem, handleEntityChange, handleLoadMore },
    network: { isLoading, isLoadingMore, hasMore, filters, results: searchResults, totalCount },
  } = useGlobalSearchPanel({ searchText, onClose });

  const listRef = useRef<HTMLUListElement>(null);
  const itemsToDisplay = filters.text ? searchResults : results;

  const handleScroll = useCallback(() => {
    const container = listRef.current;
    if (!container || !hasMore || isLoading) {
      return;
    }

    const { scrollTop, scrollHeight, clientHeight } = container;
    if (scrollTop + clientHeight >= scrollHeight - 1) {
      handleLoadMore();
    }
  }, [handleLoadMore, hasMore, isLoading]);

  const resultHeaderText = useMemo(() => {
    if (isLoading && !totalCount) {
      return 'Loading...';
    }
    if (filters.text) {
      if (totalCount > 0) {
        return `Results Found: ${totalCount}`;
      }
      return 'No results found';
    }
    if (!filters.text && results.length) {
      return `Recently Searched: ${results.length}`;
    }
  }, [isLoading, searchResults, results, filters.text, totalCount]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Typography variant="body-strong" className={styles.header_title}>
          Search by
        </Typography>
        <div className={styles.entity_buttons}>
          {searchEntities.map(entity => (
            <button
              key={entity}
              data-active={(filters.filters?.entity ?? 'all') === entity}
              className={styles.entity_button}
              onClick={() => handleEntityChange(entity)}
            >
              <Typography variant="body-strong" className={styles.entity_button_text}>
                {toTitleCase(entity)}
              </Typography>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className={styles.results_header}>
          <Typography variant="body-medium" className={styles.results_header_title}>
            {resultHeaderText}
          </Typography>
        </div>

        <ul ref={listRef} className={styles.list} onScroll={filters.text ? handleScroll : undefined}>
          {itemsToDisplay.map((item, index) => (
            <GlobalSearchPanelRow
              key={`${item.fieldId}-${index}`}
              item={item}
              onClick={handleItemClick}
              {...(!filters.text ? { onRemove: handleRemoveItem } : {})}
            />
          ))}
        </ul>
        {isLoadingMore && (
          <div className={styles.loader_container}>
            <CircularProgress size={20} />
          </div>
        )}
      </div>
    </div>
  );
};

export default GlobalSearchPanel;
