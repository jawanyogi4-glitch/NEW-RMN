import { RadioGroup } from 'carter-dsl';
import isEqual from 'lodash/isEqual';

interface IReportRadioGroup<T> {
  options: { label: string; value: T }[];
  value: T | null;
  onValueChange: (newValue: T) => void;
  disabled?: boolean;
  label?: string;
  required?: boolean;
  tooltip?: string;
  errorMessage?: string;
  className?: string;
}

/**
 * Values are addressed by option index so that callers can keep using non-string
 * discriminators (booleans, enums, objects) that the DSL RadioGroup does not accept.
 */
const ReportRadioGroup = <Type,>(props: IReportRadioGroup<Type>) => {
  const { options, value, onValueChange, disabled, label, required, tooltip, errorMessage, className } = props;

  const selectedIndex = options.findIndex(option => isEqual(option.value, value));

  return (
    <RadioGroup
      className={className}
      variant="container"
      orientation="horizontal"
      fullWidth
      disabled={disabled}
      label={label ? { label, required, tooltip } : undefined}
      helperText={errorMessage}
      validationState={errorMessage ? 'error' : 'none'}
      options={options.map((option, index) => ({ value: String(index), label: option.label }))}
      value={selectedIndex === -1 ? undefined : String(selectedIndex)}
      onValueChange={next => {
        const option = options[Number(next)];
        if (option) {
          onValueChange(option.value);
        }
      }}
    />
  );
};

export default ReportRadioGroup;
