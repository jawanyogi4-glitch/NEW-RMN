import React from 'react';
import { Checkbox } from 'carter-dsl';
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
    const newList = checked ? [...selected, value] : selected.filter(item => !isEqual(item, value));
    onCheckboxChange?.(newList);
  };

  return (
    <div className={styles.container}>
      {HeaderComponent ? <HeaderComponent /> : null}
      <div className={styles.checkbox_wrapper}>
        {options.map(({ label, value }) => (
          <Checkbox
            id={label}
            key={label}
            label={label}
            size="medium"
            checked={selected.some(item => isEqual(item, value))}
            data-testid="metrics"
            onCheckedChange={checked => handleCheckboxChange(value, checked)}
          />
        ))}
      </div>
    </div>
  );
};

export default ReportCheckboxGroup;
