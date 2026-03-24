// Common types for reusable selection field components

export type SelectionFieldOption = {
  type: string;
  item: { name: string; status?: boolean };
  id: string | number;
};

export interface BaseSelectionFieldProps {
  selectedItems: Array<SelectionFieldOption>;
  handleAddClick: (item: SelectionFieldOption) => void;
}

export interface SelectionFieldResultProps<T extends SelectionFieldOption = SelectionFieldOption> {
  selectedList?: Array<T>;
  handleItemRemove: (item: T) => void;
  groupings?: Array<{
    key: string;
    label: string;
    filter: (item: T) => boolean;
  }>;
  noDataMessage?: {
    title: string;
    description: string;
  };
  showSelectedCount?: boolean;
  resultHeader?: string;
  showGroupLabel?: boolean;
}

export interface SelectionFieldConfig {
  searchPlaceholder: string;
  pageSize?: number;
  pageSizeOptions?: number[];
  showPagination?: boolean;
  testId?: string;
}
