import { useMemo, useState } from 'react';
import { useFormikContext } from 'formik';

interface UseOffsiteAdItemPlacementParams {
  fieldKey: string;
  possibleValues?: Array<string | null> | null;
  value: unknown;
  onChange: (value: string[]) => void;
}

const placementOptionsFromPossibleValues = (possibleValues?: Array<string | null> | null): string[] =>
  (possibleValues ?? []).filter((v): v is string => v != null && v !== '');

const selectedSetFromValue = (value: unknown): Set<string> => {
  if (!Array.isArray(value)) return new Set();
  const ids = value
    .map(item => {
      if (item == null) return '';
      if (typeof item === 'string' || typeof item === 'number') return String(item);
      return '';
    })
    .filter(Boolean);
  return new Set(ids);
};

const filterPlacementsBySearch = (placements: string[], searchQuery: string): string[] => {
  const query = searchQuery.trim().toLowerCase();
  if (!query) return placements;
  return placements.filter(placement => placement.toLowerCase().includes(query));
};

const getSelectAllState = (filteredPlacements: string[], selectedSet: Set<string>) => {
  if (filteredPlacements.length === 0) {
    return { allSelected: false, someSelected: false };
  }
  const selectedCount = filteredPlacements.filter(placement => selectedSet.has(placement)).length;
  return {
    allSelected: selectedCount === filteredPlacements.length,
    someSelected: selectedCount > 0 && selectedCount < filteredPlacements.length,
  };
};

const getSelectedPlacementsForPanel = (placements: string[], selectedSet: Set<string>): string[] =>
  placements.filter(placement => selectedSet.has(placement));

const togglePlacementSelection = (
  selected: string[],
  selectedSet: Set<string>,
  placement: string,
  checked: boolean,
): string[] => {
  if (checked) {
    if (selectedSet.has(placement)) return selected;
    return [...selected, placement];
  }
  return selected.filter(item => item !== placement);
};

const applySelectAllToFiltered = (selected: string[], filteredPlacements: string[], checked: boolean): string[] => {
  const next = new Set(selected);
  filteredPlacements.forEach(placement => {
    if (checked) next.add(placement);
    else next.delete(placement);
  });
  return Array.from(next);
};

export const useOffsiteAdItemPlacement = ({
  fieldKey,
  possibleValues,
  value,
  onChange,
}: UseOffsiteAdItemPlacementParams) => {
  const { setFieldTouched } = useFormikContext<Record<string, unknown>>();
  const [searchQuery, setSearchQuery] = useState('');

  const placements = useMemo(() => placementOptionsFromPossibleValues(possibleValues), [possibleValues]);

  const selected = useMemo(() => Array.from(selectedSetFromValue(value)), [value]);
  const selectedSet = useMemo(() => selectedSetFromValue(value), [value]);

  const filteredPlacements = useMemo(
    () => filterPlacementsBySearch(placements, searchQuery),
    [placements, searchQuery],
  );

  const { allSelected, someSelected } = useMemo(
    () => getSelectAllState(filteredPlacements, selectedSet),
    [filteredPlacements, selectedSet],
  );

  const selectedForPanel = useMemo(
    () => getSelectedPlacementsForPanel(placements, selectedSet),
    [placements, selectedSet],
  );

  const updateSelected = (next: string[]) => {
    setFieldTouched(fieldKey, true);
    onChange(next);
  };

  const handleToggle = (placement: string, checked: boolean) => {
    updateSelected(togglePlacementSelection(selected, selectedSet, placement, checked));
  };

  const handleRemove = (placement: string) => {
    handleToggle(placement, false);
  };

  const handleSelectAll = (checked: boolean) => {
    updateSelected(applySelectAllToFiltered(selected, filteredPlacements, checked));
  };

  return {
    searchQuery,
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
  };
};
