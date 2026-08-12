import { Accordion, Checkbox, Chip } from 'carter-dsl';
import styles from './switch-accordion.module.scss';

export type ApproveFields = 'adItem' | 'creative';

interface SwitchAccordionProps {
  title: string;
  list: { label: string; key: string }[];
  disabled?: boolean;
  onChange: (key: string, checked: boolean) => void;
  type: ApproveFields;
  values?: Record<string, boolean | null | undefined>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const SwitchAccordion: React.FC<SwitchAccordionProps> = ({
  disabled,
  title,
  list,
  onChange,
  values,
  open,
  onOpenChange,
}) => {
  const selectedCount = list.filter(item => !!values?.[item.key]).length;
  const itemCountLabel = `${list.length} ${list.length === 1 ? 'item' : 'items'}`;

  return (
    <Accordion
      label={
        <div className={styles.header_row}>
          <span>{title}</span>
          {selectedCount > 0 ? <Chip size="small" label={`${selectedCount} selected`} /> : null}
        </div>
      }
      description={itemCountLabel}
      open={open}
      onOpenChange={onOpenChange}
    >
      <div className={styles.checkbox_grid}>
        {list.map(item => (
          <Checkbox
            key={item.key}
            id={item.key}
            label={item.label}
            disabled={disabled}
            checked={!!values?.[item.key]}
            onCheckedChange={checked => onChange(item.key, checked)}
          />
        ))}
      </div>
    </Accordion>
  );
};

export default SwitchAccordion;
