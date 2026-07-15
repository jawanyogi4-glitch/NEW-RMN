import React from 'react';
import { CarterCheckbox, SearchInput, Typography, carterColors } from 'shyftlabs-dsl';
import { EditableTypedTranslation } from 'types';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { CloseIcon } from '@/lib/icons';
import { toTitleCase } from '@/common/helpers';
import { useOffsiteAdItemPlacement } from '../../../../helper/offsite-ad-item-placement.hook';
import styles from './offsite-ad-item-placement.module.scss';

interface OffsiteAdItemPlacementProps {
  field: EditableTypedTranslation;
  value: unknown;
  onChange: (value: string[]) => void;
  errorMessage?: string;
}

const OffsiteAdItemPlacement: React.FC<OffsiteAdItemPlacementProps> = ({ field, value, onChange, errorMessage }) => {
  const isReadOnly = !field.isEditable;
  const {
    setSearchQuery,
    placements,
    filteredPlacements,
    selectedSet,
    selectedForPanel,
    allSelected,
    someSelected,
    handleToggle,
    handleRemove,
    handleSelectAll,
  } = useOffsiteAdItemPlacement({
    fieldKey: field.key,
    possibleValues: field.possibleValues,
    value,
    onChange,
  });

  const renderAvailableList = () => {
    if (placements.length === 0) {
      return (
        <NoDataPlaceholder
          className={styles.empty_state}
          title="No Placements Found"
          description="No placement options are available."
        />
      );
    }
    if (filteredPlacements.length === 0) {
      return (
        <div className={styles.empty_state}>
          <Typography variant="body-regular" color={carterColors['text-400']}>
            No placements match your search.
          </Typography>
        </div>
      );
    }
    return filteredPlacements.map(placement => (
      <div key={placement} className={styles.placement_row}>
        <CarterCheckbox
          checked={selectedSet.has(placement)}
          disabled={isReadOnly}
          onChange={({ target }) => handleToggle(placement, target.checked)}
        />
        <Typography variant="body-medium" color={carterColors['text-900']}>
          {toTitleCase(placement)}
        </Typography>
      </div>
    ));
  };

  return (
    <div className={styles.container}>
      <div className={styles.section_title}>
        <Typography variant="body-regular" color={carterColors['text-800']}>
          Select Placement
        </Typography>
      </div>

      <div className={styles.placement_panel}>
        <div className={styles.column_headers}>
          <div className={styles.column_header}>
            <Typography variant="body-regular" color={carterColors['text-900']}>
              Channels & Placements
            </Typography>
          </div>
          <div className={styles.column_header}>
            <Typography variant="body-regular" color={carterColors['text-900']}>
              Selected Placements
            </Typography>
          </div>
        </div>

        <div className={styles.columns}>
          <div className={styles.available_column}>
            <div className={styles.search_toolbar}>
              <SearchInput className={styles.search_input} onSearch={setSearchQuery} placeholder="Search Placement" />
            </div>

            <div className={styles.select_all_row}>
              <div className={styles.select_all_checkbox}>
                <CarterCheckbox
                  checked={allSelected}
                  indeterminate={someSelected}
                  disabled={isReadOnly || filteredPlacements.length === 0}
                  onChange={({ target }) => handleSelectAll(target.checked)}
                />
                <Typography variant="body-regular" color={carterColors['text-800']}>
                  Select All
                </Typography>
              </div>
              <Typography variant="body-regular" color={carterColors['text-400']}>
                {`Total Count: ${filteredPlacements.length}`}
              </Typography>
            </div>

            <div className={styles.available_list}>{renderAvailableList()}</div>
          </div>

          <div className={styles.selected_column}>
            <div className={styles.selected_body}>
              {selectedForPanel.length > 0 ? (
                <div className={styles.selected_list}>
                  {selectedForPanel.map(placement => (
                    <div key={placement} className={styles.selected_item}>
                      <Typography variant="body-medium" color={carterColors['text-900']}>
                        {toTitleCase(placement)}
                      </Typography>
                      {!isReadOnly && (
                        <CloseIcon
                          size={16}
                          className={styles.remove_icon}
                          color={carterColors['brand-400']}
                          onClick={() => handleRemove(placement)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <NoDataPlaceholder
                  className={styles.empty_state}
                  title="No Placements Selected"
                  description="No placements selected. Choose from available placements."
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className={styles.error_message}>
          <Typography variant="caption-regular" color={carterColors['red-500']}>
            {errorMessage}
          </Typography>
        </div>
      )}
    </div>
  );
};

export default OffsiteAdItemPlacement;
