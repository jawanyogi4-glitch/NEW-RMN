import React from 'react';
import { CarterCheckbox } from 'shyftlabs-dsl';
import isEqual from 'lodash/isEqual';
import styles from '../../../styles/forms/common/report-checkbox-group.module.scss';

interface IReportCheckboxGroup<T> {
  options: { label: string; value: T }[];
  selected: T[];
  onCheckboxChange?: (newList: T[]) => void;
  HeaderComponent?: React.ComponentType;
}

const ReportCheckboxGroup = <Type,>(props: IReportCheckboxGroup<Type>) => {
  const { options, selected, HeaderComponent, onCheckboxChange } = props;

  const handleCheckboxChange = (value: Type, checked: boolean) => {
    const newList = checked ? [...selected, value] : selected.filter(item => item !== value);
    if (onCheckboxChange) {
      onCheckboxChange(newList);
    }
  };

  return (
    <div className={styles.container}>
      {HeaderComponent ? <HeaderComponent /> : null}
      <div className={styles.checkbox_wrapper}>
        {options.map(({ label, value }) => (
          <CarterCheckbox
            id={label}
            label={label}
            key={label}
            checked={selected.some(metric => isEqual(metric, value))}
            data-testid="metrics"
            onChange={({ target }) => {
              handleCheckboxChange(value, target.checked);
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default ReportCheckboxGroup;
