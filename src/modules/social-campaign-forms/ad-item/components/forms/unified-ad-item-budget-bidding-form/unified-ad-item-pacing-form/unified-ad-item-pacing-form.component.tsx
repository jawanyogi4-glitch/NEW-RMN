import { carterColors, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { UniversalFieldConfig } from 'types';
import { ClockFading } from '@/lib/icons';
import { UnifiedAdItemFormInput } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import { useAdItemFormStatus } from '@/modules/social-campaign-forms/ad-item/context/ad-item-status.provider';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import RadioWithNote from '@/components/radio-with-note/radio-with-note.component';
import styles from './unified-ad-item-pacing-form.module.scss';

interface IUnifiedAdItemPacingForm {
  configData?: Array<UniversalFieldConfig>;
}

const UnifiedAdItemPacingForm: React.FC<IUnifiedAdItemPacingForm> = props => {
  const { configData } = props;
  const { isViewMode } = useAdItemFormStatus();

  const { values, errors, setFieldValue } = useFormikContext<UnifiedAdItemFormInput>();

  const pacingOptions = configData
    ?.find(item => item.field === 'budget_pacing')
    ?.values?.map(item => ({
      label: item.name,
      value: item.value,
      note: item.metadata?.info ?? '',
    }));

  return (
    <FormCardLayout
      headerProps={{
        icon: <ClockFading color={carterColors['yellow-500']} />,
        iconVariant: 'warning',
        title: 'Pacing Strategy',
        subTitle: 'Controls how budget is distributed across the flight',
      }}
    >
      <div className={styles.container}>
        {pacingOptions?.map(item => {
          return (
            <RadioWithNote
              key={item.value}
              item={item}
              disabled={isViewMode}
              checked={values.budgetPacing === item.value}
              onChange={value => setFieldValue('budgetPacing', value)}
            />
          );
        })}
        {!!errors.budgetPacing && <Typography color={carterColors['red-700']}>{errors.budgetPacing}</Typography>}
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAdItemPacingForm;
