import { CarterRadioGroup } from 'shyftlabs-dsl';
import isEqual from 'lodash/isEqual';
import styles from '../../../styles/forms/common/report-radio-group.module.scss';

interface IReportRadioGroup<T> {
  options: { label: string; value: T }[];
  value: T | null;
  onValueChange: (newValue: T) => void;
  disabled?: boolean;
}

const ReportRadioGroup = <Type,>(props: IReportRadioGroup<Type>) => {
  const { options, value, onValueChange, disabled } = props;
  return (
    <CarterRadioGroup
      radioFirst
      className={styles.container}
      options={options.map(item => ({
        ...item,
        mainClass: isEqual(item.value, value) ? styles.main_class_active : styles.main_class,
      }))}
      value={value as Type}
      onValueChange={onValueChange}
      disabled={disabled}
    />
  );
};

export default ReportRadioGroup;
