import { useMemo, useRef, useState } from 'react';
import debounce from 'lodash/debounce';
import { Popover } from '@mui/material';
import { Search } from 'lucide-react';
import styles from './global-searchbar.module.scss';
import GlobalSearchPanel from './global-search-panel/global-search-panel.component';

const PLACEHOLDER = 'Search campaigns, advertisers, creatives';
const DEBOUNCE_MS = 1000;

interface GlobalSearchbarProps {
  disabled?: boolean;
}

const GlobalSearchbar: React.FC<GlobalSearchbarProps> = ({ disabled }) => {
  const [open, setOpen] = useState<boolean>(false);
  const [popoverWidth, setPopoverWidth] = useState<number>();
  const [inputValue, setInputValue] = useState('');
  const [searchText, setSearchText] = useState('');
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const debouncedSetSearchText = useMemo(() => debounce((value: string) => setSearchText(value), DEBOUNCE_MS), []);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setInputValue(value);
    debouncedSetSearchText(value);
  };

  const handleFocus = () => {
    if (disabled || !anchorRef.current) {
      return;
    }

    setPopoverWidth(anchorRef.current.offsetWidth);
    setOpen(true);
  };

  const handleClose = () => {
    setInputValue('');
    setSearchText('');
    setOpen(false);
    inputRef.current?.blur();
  };

  return (
    <>
      <div ref={anchorRef} className={[styles.container, open ? styles.open : ''].filter(Boolean).join(' ')}>
        <Search size={16} className={styles.icon} aria-hidden />
        <input
          ref={inputRef}
          type="text"
          className={styles.input}
          placeholder={PLACEHOLDER}
          disabled={disabled}
          value={inputValue}
          onChange={handleChange}
          onClick={handleFocus}
          data-testid="global-searchbar"
        />
      </div>
      <Popover
        open={open}
        onClose={handleClose}
        anchorEl={anchorRef.current}
        classes={{
          paper: styles.popover,
        }}
        slotProps={{
          paper: {
            style: popoverWidth ? { width: popoverWidth } : undefined,
          },
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        disableAutoFocus
        disableEnforceFocus
      >
        <GlobalSearchPanel searchText={searchText} onClose={handleClose} />
      </Popover>
    </>
  );
};

export default GlobalSearchbar;
