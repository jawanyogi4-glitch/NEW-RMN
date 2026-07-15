import { carterColors, CarterInput, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { KeyboardEvent } from 'react';
import { Banknote } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import Field from '@/components/field/field.component';
import { getBaseNumberInputProps } from '@/layouts/social-form-layout/helper';
import { UnifiedAdItemFormInput } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import styles from './unified-ad-item-budget-form.module.scss';

const UnifiedAdItemBudgetForm = () => {
  const { touched, errors, values, handleChange, handleBlur } = useFormikContext<UnifiedAdItemFormInput>();

  const budgetBaseInput = {
    iconProps: {
      start: [{ icon: <Typography>$</Typography> }],
      end: [{ icon: <Typography variant="body-regular">USD</Typography> }],
    },
    onKeyDown: (evt: KeyboardEvent<HTMLInputElement>) => {
      if (evt.key === 'e' || evt.key === 'E') {
        evt.preventDefault();
      }
    },
    onInput: (e: any) => {
      const value = e.target.value;
      const decimalPart = value.split('.')[1];
      if (decimalPart && decimalPart.length > 2) {
        e.target.value = parseFloat(value).toFixed(2);
      }
    },
  };

  return (
    <FormCardLayout
      headerProps={{
        title: 'Budget',
        icon: <Banknote color={carterColors['green-500']} />,
        iconVariant: 'success',
        subTitle: 'Set lifetime and daily spend limits for this ad item',
      }}
    >
      <div className={styles.container}>
        <Field
          label="Set Lifetime Budget Cap"
          fullWidth
          required
          errorMessage={errors.lifetimeBudget}
          footerNote="Total spend limit for the full flight of this ad item"
        >
          <CarterInput
            id="lifetimeBudget"
            name="lifetimeBudget"
            value={values.lifetimeBudget}
            onChange={handleChange}
            {...getBaseNumberInputProps()}
            hideSpinButtons
            onBlur={handleBlur}
            placeholder="Enter Lifetime Budget Cap"
            {...budgetBaseInput}
          />
        </Field>

        <Field
          label={
            <span>
              Daily Budget Cap <span className={styles.optional_label}>(Optional)</span>
            </span>
          }
          fullWidth
          errorMessage={touched.dailyBudget && errors.dailyBudget}
          footerNote="Max per day. Set to 0 for no daily cap."
        >
          <CarterInput
            id="dailyBudget"
            name="dailyBudget"
            value={values.dailyBudget}
            {...getBaseNumberInputProps()}
            hideSpinButtons
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Enter Daily Budget Cap"
            {...budgetBaseInput}
          />
        </Field>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAdItemBudgetForm;
