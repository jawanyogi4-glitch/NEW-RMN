import { PropsWithChildren, memo, useMemo, useState } from 'react';
import debounce from 'lodash/debounce';
import clsx from 'clsx';
import {
  Autocomplete,
  AutocompleteProps,
  CircularProgress,
  FormHelperText,
  Paper,
  TextFieldProps,
} from '@/lib/material-ui';
import { RMNInput } from '../input';
import styles from './singular-auto-complete.module.scss';

interface ISingularAutoCompleteProps<T> {
  testId?: string;
  disabled?: boolean;
  options: T[];
  value?: T | null;
  autoCompleteProps: Omit<AutocompleteProps<T, boolean, boolean, boolean>, 'renderInput' | 'disabled' | 'options'>;
  renderInputProps?: TextFieldProps;
  handleScroll?: () => void;
  handleSearch?: (searchText: string) => void;
  maxLength?: string;
}

const PaperComponent: React.FC<PropsWithChildren<any>> = memo(({ children, isLoading }) => {
  return (
    <Paper
      className={styles.paper}
      onMouseDown={event => {
        const target = event.target as HTMLElement;
        if (target.closest('[role="listbox"]')) {
          return;
        }
        event.preventDefault();
      }}
    >
      {children}
      {isLoading && (
        <div className={styles.spinner_wrapper}>
          <CircularProgress size="18px" />
        </div>
      )}
    </Paper>
  );
});

const SingularAutoComplete: React.FC<ISingularAutoCompleteProps<any>> = <
  T extends string | number | { [key: string]: any },
>(
  props: ISingularAutoCompleteProps<T>,
) => {
  const {
    disabled,
    testId,
    value,
    options,
    maxLength,
    autoCompleteProps,
    renderInputProps,
    handleSearch,
    handleScroll,
  } = props;
  const { ListboxProps: listboxPropsFromAutoComplete, ...restAutoCompleteProps } = autoCompleteProps;
  const [searchText, setSearchText] = useState<string>('');

  const debouncedSearch = useMemo(
    () =>
      debounce(search => {
        if (handleSearch) {
          handleSearch(search);
        }
      }, 1000),
    [handleSearch],
  );

  const handleSearchTextChange = (search: string) => {
    if (search !== searchText) {
      setSearchText(search);
      // setScrollPosition(0);
      debouncedSearch(search);
    }
  };

  const onScrollLocal = (scroll: EventTarget & HTMLElement) => {
    const { scrollTop, clientHeight, scrollHeight } = scroll;
    const currPosition = Math.floor(scrollHeight - scrollTop);
    if (currPosition - clientHeight <= 1 && handleScroll) {
      handleScroll();
    }
  };

  const mergedListboxProps = useMemo(
    () => ({
      ...listboxPropsFromAutoComplete,
      className: clsx(styles.listbox, listboxPropsFromAutoComplete?.className),
      onScroll: (event: React.UIEvent<HTMLUListElement>) => {
        onScrollLocal(event.currentTarget);
        listboxPropsFromAutoComplete?.onScroll?.(event);
      },
      onWheel: (event: React.WheelEvent<HTMLUListElement>) => {
        event.stopPropagation();
        listboxPropsFromAutoComplete?.onWheel?.(event);
      },
    }),
    [listboxPropsFromAutoComplete, handleScroll],
  );

  // Extract helperText to render it outside of Autocomplete for proper text selection
  const { helperText, ...restInputProps } = renderInputProps || {};

  return (
    <div className={styles.autocomplete_wrapper}>
      <Autocomplete
        data-testid={testId}
        options={options}
        PaperComponent={PaperComponent}
        disabled={disabled}
        slotProps={{
          paper: {
            isLoading: restAutoCompleteProps?.loading,
          } as any,
        }}
        ListboxProps={mergedListboxProps}
        value={value}
        onOpen={() => {
          if (!value) {
            handleSearchTextChange('');
          } else {
            handleSearchTextChange(searchText ?? '');
          }
        }}
        onClose={() => {
          handleSearchTextChange('');
        }}
        onInputChange={(_event, _value, reason) => {
          if (reason === 'clear') {
            handleSearchTextChange(_value);
          }
        }}
        renderInput={params => (
          <RMNInput
            {...params}
            {...restInputProps}
            value={searchText}
            inputProps={{ ...params.inputProps, maxLength: maxLength }}
            onChange={({ target }) => handleSearchTextChange(target.value)}
          />
        )}
        {...restAutoCompleteProps}
      />
      {helperText && (
        <FormHelperText className={styles.helper_text}>{helperText}</FormHelperText>
      )}
    </div>
  );
};

SingularAutoComplete.defaultProps = {
  testId: undefined,
  value: null,
  disabled: false,
  renderInputProps: {},
  handleScroll: () => {},
  handleSearch: () => {},
};

export default SingularAutoComplete;
