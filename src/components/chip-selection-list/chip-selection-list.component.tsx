import { useMemo } from 'react';
import { Typography } from 'shyftlabs-dsl';
import styles from './chip-selection-list.module.scss';

export interface ChipSelectionOption {
  label: string;
  value: string;
  /** When `true`, the chip is not clickable. Omitted or `false` means selectable. */
  disabled?: boolean;
}

interface IChipSelectionList {
  options: ChipSelectionOption[];
  mode?: 'single' | 'multiple';
  includeAllOption?: boolean;
  selected?: string | string[] | null;
  getLabel?: (item: ChipSelectionOption) => React.ReactNode;
  onSelect: (item: string | string[] | null) => void;
}

const ChipSelectionList = (props: IChipSelectionList) => {
  const {
    options,
    mode = 'multiple',
    includeAllOption = false,
    onSelect,
    selected = [],
    getLabel = item => <Typography>{item.label}</Typography>,
  } = props;

  const selectableOptions = useMemo(() => options.filter(o => !o.disabled), [options]);
  const selectableCount = selectableOptions.length;

  const isAllSelected = Array.isArray(selected) && selected.length === options.filter(o => !o.disabled).length;
  const isSelected = (value: string) => (Array.isArray(selected) ? selected.includes(value) : selected === value);

  const isOptionSelectable = (item: ChipSelectionOption) => !item.disabled;

  const handleChipClick = (item: ChipSelectionOption) => {
    if (!isOptionSelectable(item)) {
      return;
    }

    if (mode === 'single') {
      onSelect(item.value);
      return;
    }

    const selectedValues = Array.isArray(selected) ? selected : [];
    const isCurrentSelected = selectedValues.includes(item.value);
    const nextSelectedValues = isCurrentSelected
      ? selectedValues.filter(v => v !== item.value)
      : [...selectedValues, item.value];

    if (includeAllOption && selectableCount > 0 && nextSelectedValues.length === selectableCount) {
      onSelect(null);
      return;
    }

    onSelect(nextSelectedValues);
  };

  return (
    <div className={styles.container}>
      {includeAllOption && (
        <button type="button" className={styles.chip_item} data-active={isAllSelected} onClick={() => onSelect(null)}>
          <Typography>All</Typography>
        </button>
      )}
      {options.map(item => {
        const selectable = isOptionSelectable(item);
        return (
          <button
            type="button"
            key={item.value}
            disabled={!selectable}
            data-active={selectable && isSelected(item.value)}
            className={styles.chip_item}
            onClick={() => handleChipClick(item)}
          >
            {getLabel(item)}
          </button>
        );
      })}
    </div>
  );
};

export default ChipSelectionList;
