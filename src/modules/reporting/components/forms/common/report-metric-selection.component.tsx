import { CarterCheckbox } from 'shyftlabs-dsl';
import { useEffect, useState } from 'react';
import { useFormikContext } from 'formik';
import isEqual from 'lodash/isEqual';
import { TReportForm } from '@/modules/reporting/helper/report';
import Field from '@/components/field/field.component';
import styles from '../../../styles/forms/common/report-metric-selection.module.scss';
import ReportRadioGroup from './report-radio-group.component';

interface IReportMetricSelection {
  selected?: string[];
  fieldKey: string;
  metrics: { label: string; value: string }[];
  errorMessage?: string;
  disableMarginTop?: boolean;
  enableBorderBottom?: boolean;
}

const ReportMetricSelection: React.FC<IReportMetricSelection> = props => {
  const {
    metrics = [],
    selected = [],
    fieldKey,
    errorMessage,
    disableMarginTop = false,
    enableBorderBottom = false,
  } = props;
  const [isAllMetricSelected, setIsAllMetricSelected] = useState<boolean>(false);

  const { setFieldValue } = useFormikContext<TReportForm>();

  const handleAllCheckboxClick = (isAllSelected: boolean) => {
    setFieldValue(fieldKey, isAllSelected ? metrics.map(item => item.value) : []);
    setIsAllMetricSelected(isAllSelected);
  };

  useEffect(() => {
    setIsAllMetricSelected(metrics.length === selected.length);
  }, [metrics, selected]);

  return (
    <div className={styles.container} data-enable-border-bottom={enableBorderBottom} data-no-margin={disableMarginTop}>
      <Field
        label="Select Metric"
        required
        moreInfo="Only selected metrics will be compiled into the report"
        errorMessage={errorMessage}
      >
        <ReportRadioGroup
          options={[
            {
              label: 'All Metric',
              value: true,
            },
            {
              label: 'Select Manually',
              value: false,
            },
          ]}
          value={isAllMetricSelected}
          onValueChange={handleAllCheckboxClick}
        />
        <div className={styles.checkbox_wrapper}>
          {metrics.map(({ label, value }) => (
            <CarterCheckbox
              id={label}
              key={value}
              label={label}
              checked={selected.some(metric => isEqual(metric, value))}
              data-testid="metrics"
              onChange={({ target }) => {
                setFieldValue(
                  fieldKey,
                  target.checked ? [...selected, value] : selected.filter(item => item !== value),
                );
              }}
            />
          ))}
        </div>
      </Field>
    </div>
  );
};

export default ReportMetricSelection;
