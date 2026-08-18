import { useFormikContext } from 'formik';
import { EditableTypedTranslation } from 'types';
import { useMemo } from 'react';
import { carterColors } from 'shyftlabs-dsl';
import ConfigurableFormField, {
  ConfigurableFormFieldDatePickerProps,
} from '@/components/configurable-form-field/configurable-form-field.component';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser from '@/lib/date-time-parser';
import {
  groupOffsiteCampaignFields,
  isOffsiteCampaignDateField,
} from '@/modules/social-campaign-forms/helpers/offsite-campaign-form.helper';
import { isDv360DspChannel } from '@/modules/social-campaign-forms/creative/utils/dv360-native-creative.util';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { BookUser, ClockFading, FileTextIcon, Banknote } from '@/lib/icons';
import styles from './offsite-campaign-form.module.scss';

interface OffsiteCampaignFormProps {
  editableFields: Array<EditableTypedTranslation>;
  dspCode?: string | null;
}

const getTimeFieldAdditionalProps = (
  field: EditableTypedTranslation,
  values: Record<string, unknown>,
  timeZone: string,
): ConfigurableFormFieldDatePickerProps | undefined => {
  if (!isOffsiteCampaignDateField(field)) return undefined;

  return {
    withTimezone: true,
    pickerType: field.key === 'endDate' ? 'endDate' : 'startDate',
    calendarProps: {
      minDateTime:
        field.key === 'endDate' && values.startDate
          ? DateTimeParser.tz(values.startDate, timeZone)
          : DateTimeParser.tz(timeZone),
    },
  };
};

const OffsiteCampaignForm: React.FC<OffsiteCampaignFormProps> = ({ editableFields, dspCode }) => {
  const { values, setFieldValue, errors, touched, submitCount } = useFormikContext<Record<string, unknown>>();
  const { timeZone } = useAccount();
  // Channel-status edit only: DV360 date fields are date-only (no time picker).
  const dateOnly = isDv360DspChannel(dspCode);

  const getFieldError = (key: string) => {
    const error = errors[key];
    if (!error) return undefined;
    return touched[key] || submitCount > 0 ? String(error) : undefined;
  };

  const { basicFields, timeFields, otherFields, budgetFields } = useMemo(
    () => groupOffsiteCampaignFields(editableFields),
    [editableFields],
  );

  return (
    <div className={styles.container}>
      {basicFields.length > 0 && (
        <FormCardLayout
          headerProps={{ title: 'Basic Details', subTitle: 'Basic information about the campaign', icon: <BookUser /> }}
        >
          <div className={styles.form_card_layout}>
            {basicFields.map(field => (
              <ConfigurableFormField
                key={field.key}
                field={field}
                value={values[field.key]}
                onChange={newValue => setFieldValue(field.key, newValue)}
                dateOnly={dateOnly}
                errorMessage={getFieldError(field.key)}
              />
            ))}
          </div>
        </FormCardLayout>
      )}

      {timeFields.length > 0 && (
        <FormCardLayout
          headerProps={{
            title: 'Campaign Time',
            subTitle: 'The time range for the campaign',
            icon: <ClockFading color={carterColors['yellow-500']} />,
            iconVariant: 'warning',
          }}
        >
          <div className={styles.form_card_layout}>
            {timeFields.map(field => (
              <ConfigurableFormField
                key={field.key}
                field={field}
                value={values[field.key]}
                onChange={newValue => setFieldValue(field.key, newValue)}
                additionalProps={getTimeFieldAdditionalProps(field, values, timeZone)}
                dateOnly={dateOnly}
                errorMessage={getFieldError(field.key)}
              />
            ))}
          </div>
        </FormCardLayout>
      )}
      {budgetFields.length > 0 && (
        <FormCardLayout
          headerProps={{
            title: 'Bid and Budget',
            subTitle: 'Set the bid and budget for the campaign',
            icon: <Banknote color={carterColors['green-500']} />,
            iconVariant: 'success',
          }}
        >
          <div className={styles.form_card_layout}>
            {budgetFields.map(field => (
              <ConfigurableFormField
                key={field.key}
                field={field}
                value={values[field.key]}
                onChange={newValue => setFieldValue(field.key, newValue)}
                dateOnly={dateOnly}
                errorMessage={getFieldError(field.key)}
              />
            ))}
          </div>
        </FormCardLayout>
      )}
      {otherFields.length > 0 && (
        <FormCardLayout
          headerProps={{
            title: 'Additional Details',
            subTitle: 'Additional information about the campaign',
            icon: <FileTextIcon />,
          }}
        >
          <div className={styles.form_card_layout}>
            {otherFields.map(field => (
              <ConfigurableFormField
                key={field.key}
                field={field}
                value={values[field.key]}
                onChange={newValue => setFieldValue(field.key, newValue)}
                dateOnly={dateOnly}
                errorMessage={getFieldError(field.key)}
              />
            ))}
          </div>
        </FormCardLayout>
      )}
    </div>
  );
};

export default OffsiteCampaignForm;
