import { Variable, VariableType } from 'types';
import { CarterInput, Tooltip } from 'shyftlabs-dsl';
import Field from '@/components/field/field.component';
import { truncateString } from '@/common/helpers';
import MediaPicker from './media-picker.component';

interface IDynamicFields {
  values: any[];
  disabled?: boolean;
  variables?: Variable[] | null;
  handleValueChange: (values: any[]) => void;
}

const VariableFields: React.FC<IDynamicFields> = (props: IDynamicFields) => {
  const { values = [], disabled, variables = [], handleValueChange } = props;
  if (!variables?.length) {
    return null;
  }

  const handleChange = (variableItem: Variable, value: any) => {
    const isAlreadyAdded = values.find(item => item.key === variableItem.id);
    let newValues;
    if (isAlreadyAdded) {
      newValues = values.map(item => (item.key === variableItem.id ? { ...item, value } : item));
    } else {
      newValues = [
        ...values,
        { key: variableItem.id, name: variableItem.name, value, placeholder: variableItem?.placeholder?.slice(1, -1) },
      ];
    }
    handleValueChange(newValues);
  };

  return (
    <>
      {variables.map(item => (
        <Field
          label={<Tooltip title={item.name}>{truncateString(item.name ?? 'Field Name', 50)}</Tooltip>}
          key={item.id}
        >
          {item.type === VariableType.File ? (
            <MediaPicker
              disabled={disabled}
              contentUrl={values.find(val => val.key === item.id)?.value}
              onMediaSelect={value => handleChange(item, value)}
            />
          ) : (
            <CarterInput
              disabled={disabled}
              value={values.find(val => val.key === item.id)?.value}
              placeholder={item.placeholder ?? 'Field Placeholder'}
              onChange={({ target }) => handleChange(item, target.value)}
            />
          )}
        </Field>
      ))}
    </>
  );
};

export default VariableFields;
