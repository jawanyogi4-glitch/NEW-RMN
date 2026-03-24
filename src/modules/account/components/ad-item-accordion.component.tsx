import React from 'react';
import { CarterCheckbox, carterColors, CarterAccordion } from 'shyftlabs-dsl';

import styles from '../styles/ad-item-accordion.module.scss';

export type approveFields = 'adItem' | 'creative';
interface IAdItemAccordion {
  title: string;
  list: { label: string; key: string }[];
  disabled?: boolean;
  onChange: (key: string, checked: boolean) => void;
  type: approveFields;
  values?: any;
}

const SwitchAccordion: React.FC<IAdItemAccordion> = props => {
  const { disabled, title, list, type, onChange, values } = props;

  // Check if any items are selected to set defaultOpen
  const hasCheckedItems = list.some(item => values?.autoApproveFields?.[type]?.[item.key]);

  return (
    <CarterAccordion
      key={`${title}-accordion`}
      title={title}
      backgroundColor={carterColors['grey-200']}
      hoverColor={carterColors['grey-300']}
      defaultOpen={hasCheckedItems}
    >
      <div className={styles.checkbox_grid}>
        {list.map(item => (
          <CarterCheckbox
            key={item.key}
            id={item.key}
            label={item.label}
            disabled={disabled}
            checked={!!values?.[item.key]}
            onChange={({ target }) => {
              onChange(item.key, target.checked);
            }}
            variant="DEFAULT"
          />
        ))}
      </div>
    </CarterAccordion>
  );
};

export default SwitchAccordion;
