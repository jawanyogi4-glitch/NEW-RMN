import { carterColors, Typography } from 'shyftlabs-dsl';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { Trash2Icon } from '@/lib/icons';
import { SelectionFieldResultProps, SelectionFieldOption } from '../selection-field.types';
import styles from './selection-result.module.scss';

const SelectionResult = <T extends SelectionFieldOption = SelectionFieldOption>(
  props: SelectionFieldResultProps<T>,
) => {
  const {
    selectedList = [],
    handleItemRemove,
    groupings = [],
    noDataMessage = {
      title: 'No Selection Yet',
      description: 'Please make a selection from the list on the left',
    },
    showSelectedCount = false,
    resultHeader,
    showGroupLabel = true,
  } = props;

  // Group items by their type if groupings are provided
  const groupedItems =
    groupings.length > 0
      ? groupings.reduce((acc, group) => {
          acc[group.key] = selectedList.filter(group.filter);
          return acc;
        }, {} as Record<string, Array<(typeof selectedList)[0]>>)
      : { default: selectedList };

  return (
    <div className={styles.container}>
      {resultHeader && (
        <div className={styles.header_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            {resultHeader}
          </Typography>
          {showSelectedCount && (
            <Typography variant="body-medium" color={carterColors['text-600']}>
              Selected: {selectedList.length}
            </Typography>
          )}
        </div>
      )}

      {selectedList.length > 0 ? (
        <div className={styles.body_container}>
          {/* Show header with group label when items are selected */}
          {Object.entries(groupedItems).map(([groupKey, items]) => {
            if (items.length === 0) return null;

            const groupLabel = groupings.find(g => g.key === groupKey)?.label;

            return (
              <div key={groupKey} className={styles.group_section}>
                {/* Header section with group label */}
                {/* Group header - always show as bold header */}
                {showGroupLabel && (
                  <div className={styles.group_header_container}>
                    <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                      {groupLabel}
                    </Typography>
                  </div>
                )}

                <div className={styles.list_container}>
                  {items.map((item, index) => (
                    <div key={`${item.id}-${index}`} className={styles.list_item}>
                      <div className={styles.list_name}>
                        <Typography trimLength={30}>{item.item.name}</Typography>
                      </div>
                      <Trash2Icon size={20} color={carterColors['red-500']} onClick={() => handleItemRemove(item)} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <NoDataPlaceholder
          title={noDataMessage.title}
          className={styles.no_data_container}
          description={noDataMessage.description}
        />
      )}

      {/* Show selected count if enabled and no items selected */}
      {showSelectedCount && selectedList.length === 0 && (
        <div className={styles.header_container}>
          <Typography variant="body-medium" color={carterColors['text-600']}>
            Selected Items: {selectedList.length}
          </Typography>
        </div>
      )}
    </div>
  );
};

export default SelectionResult;
