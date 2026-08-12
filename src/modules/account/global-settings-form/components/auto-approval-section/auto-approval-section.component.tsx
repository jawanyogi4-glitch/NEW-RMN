import { useState } from 'react';
import { carterColors, Toggle, Typography } from 'carter-dsl';
import SwitchAccordion, { type ApproveFields } from '../switch-accordion/switch-accordion.component';
import styles from './auto-approval-section.module.scss';

interface AutoApprovalAccordion {
  title: string;
  list: { label: string; key: string }[];
  defaultOpen?: boolean;
}

interface AutoApprovalSectionProps {
  title: string;
  type: ApproveFields;
  isAllSelected: boolean;
  disabled?: boolean;
  values?: Record<string, boolean | null | undefined>;
  accordions: AutoApprovalAccordion[];
  onAllowAllChange: () => void;
  onFieldChange: (key: string, checked: boolean) => void;
}

const AutoApprovalSection: React.FC<AutoApprovalSectionProps> = ({
  title,
  type,
  isAllSelected,
  disabled,
  values,
  accordions,
  onAllowAllChange,
  onFieldChange,
}) => {
  const [openAccordion, setOpenAccordion] = useState(() => accordions.find(item => item.defaultOpen)?.title);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Typography variant="body-strong" color={carterColors['text-secondary']}>
          {title}
        </Typography>
        <Toggle
          id={`${type}-allow-all`}
          size="small"
          label="Allow all"
          checked={isAllSelected}
          disabled={disabled}
          onCheckedChange={onAllowAllChange}
        />
      </div>
      <div className={styles.accordion_list}>
        {accordions.map(accordion => (
          <SwitchAccordion
            key={`${type}-${accordion.title}`}
            title={accordion.title}
            type={type}
            list={accordion.list}
            values={values}
            disabled={disabled}
            open={openAccordion === accordion.title}
            onOpenChange={isOpen => setOpenAccordion(isOpen ? accordion.title : undefined)}
            onChange={onFieldChange}
          />
        ))}
      </div>
    </div>
  );
};

export default AutoApprovalSection;
