import { Accordion, Checkbox } from 'carter-dsl';
import styles from './switch-accordion.module.scss';

export type ApproveFields = 'adItem' | 'creative';

interface SwitchAccordionProps {
  title: React.ReactNode;
  list: { label: string; key: string }[];
  disabled?: boolean;
  onChange: (key: string, checked: boolean) => void;
  type: ApproveFields;
  values?: Record<string, boolean | null | undefined>;
  defaultOpen?: boolean;
}

const SwitchAccordion: React.FC<SwitchAccordionProps> = ({ disabled, title, list, onChange, values, defaultOpen }) => {
  const hasCheckedItems = list.some(item => !!values?.[item.key]);
  const itemCountLabel = `${list.length} ${list.length === 1 ? 'item' : 'items'}`;

  return (
    <Accordion label={title} description={itemCountLabel} defaultOpen={defaultOpen ?? hasCheckedItems}>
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
