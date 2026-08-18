import { ReactNode, useCallback, useMemo } from 'react';
import { ColumnDef, Select } from 'carter-dsl';

type WithId = { id?: string | null };

interface IReportEntitySelect<T extends WithId> {
  columns: ColumnDef<T, any>[];
  /** Rows for the current page set, accumulated by the caller. */
  options: T[];
  /** Currently selected rows. Kept as full objects because report payloads need more than the id. */
  selected: T[];
  onSelectionChange: (selected: T[]) => void;
  onSearch: (search: string) => void;
  onLoadMore: () => void;
  placeholder: string;
  label?: string;
  required?: boolean;
  tooltip?: string;
  helperText?: ReactNode;
  errorMessage?: string;
  loading?: boolean;
  hasNextPage?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  getRowLabel?: (row: T) => ReactNode;
  'data-testid'?: string;
}

/**
 * Bridges the report forms' object-based selection model onto the DSL `Select`
 * table menu, which addresses rows by string id.
 */
const ReportEntitySelect = <T extends WithId>(props: IReportEntitySelect<T>) => {
  const {
    columns,
    options,
    selected,
    onSelectionChange,
    onSearch,
    onLoadMore,
    placeholder,
    label,
    required,
    tooltip,
    helperText,
    errorMessage,
    loading,
    hasNextPage,
    disabled,
    readOnly,
    getRowLabel,
    'data-testid': dataTestId,
  } = props;

  const getRowId = useCallback((row: T) => String(row?.id ?? ''), []);

  // Selected rows may have been fetched on an earlier page that is no longer in
  // `options`, so keep them addressable for id -> row resolution and chip labels.
  const rowsById = useMemo(() => {
    const map = new Map<string, T>();
    for (const row of [...selected, ...options]) {
      const id = getRowId(row);
      if (id) {
        map.set(id, row);
      }
    }
    return map;
  }, [selected, options, getRowId]);

  const value = useMemo(() => selected.map(getRowId).filter(Boolean), [selected, getRowId]);

  const handleValueChange = (ids: string[]) => {
    onSelectionChange(ids.map(id => rowsById.get(id)).filter((row): row is T => Boolean(row)));
  };

  return (
    <Select
      type="table"
      data-testid={dataTestId}
      placeholder={placeholder}
      label={label ? { label, required, tooltip } : undefined}
      helperText={errorMessage || helperText}
      validationState={errorMessage ? 'error' : 'none'}
      disabled={disabled}
      readOnly={readOnly}
      value={value}
      knownData={selected}
      onValueChange={handleValueChange}
      table={{
        columns,
        data: options,
        getRowId,
        getRowLabel: row => getRowLabel?.(row) ?? getRowId(row),
        totalCount: hasNextPage ? options.length + 1 : options.length,
        loading,
        enableRowSelection: true,
        onSearch,
        onLoadMore,
      }}
    />
  );
};

export default ReportEntitySelect;
