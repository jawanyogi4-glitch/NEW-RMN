import { Callout, RadioGroup, TextField, Typography } from 'carter-dsl';
import { useFormikContext } from 'formik';
import { EnumOffsiteInvoiceTerm, EnumOffsitePaymentTerm, OffsiteFeesInput } from 'types';
import { getTouchedFieldError } from '@/common/form-helper';
import styles from './offsite-media-fees-terms.module.scss';

interface OffsiteMediaFeesTermsProps {
  disabled?: boolean;
  feeFieldsDisabled?: boolean;
  billingFieldsDisabled?: boolean;
}

const OffsiteMediaFeesTerms: React.FC<OffsiteMediaFeesTermsProps> = ({
  disabled = false,
  feeFieldsDisabled,
  billingFieldsDisabled,
}) => {
  const feeDisabled = feeFieldsDisabled ?? disabled;
  const billingDisabled = billingFieldsDisabled ?? disabled;
  const { values, errors, touched, getFieldProps, setFieldValue, setFieldTouched } =
    useFormikContext<OffsiteFeesInput>();

  const mediaFeeError = getTouchedFieldError(touched, errors, 'mediaHostingFee.mediaFeePct');
  const paymentTermError = getTouchedFieldError(touched, errors, 'mediaHostingFee.paymentTerm');
  const invoiceTermError = getTouchedFieldError(touched, errors, 'mediaHostingFee.invoiceTerm');

  return (
    <div className={styles.container}>
      <Typography variant="heading-medium" className={styles.title}>
        Media Fee & Billing Terms
      </Typography>
      <div className={styles.row_container}>
        <TextField
          label={{ label: 'Media Fee', required: true }}
          placeholder="Add Percentage"
          type="number"
          min={0}
          disabled={feeDisabled || disabled}
          trailingIcon="%"
          {...getFieldProps('mediaHostingFee.mediaFeePct')}
          validationState={mediaFeeError ? 'error' : 'none'}
          helperText={mediaFeeError}
        />
        <RadioGroup
          label={{ label: 'Payment Terms', required: true }}
          name="mediaHostingFee.paymentTerm"
          orientation="horizontal"
          size="medium"
          className={styles.radio_group}
          disabled={billingDisabled}
          value={values.mediaHostingFee.paymentTerm}
          onValueChange={value => {
            setFieldValue('mediaHostingFee.paymentTerm', value);
            setFieldTouched('mediaHostingFee.paymentTerm', true, false);
          }}
          options={[
            { label: 'Net 30', value: EnumOffsitePaymentTerm.Net30 },
            { label: 'Net 45', value: EnumOffsitePaymentTerm.Net45 },
          ]}
          validationState={paymentTermError ? 'error' : 'none'}
          helperText={paymentTermError}
        />
      </div>
      <RadioGroup
        label={{ label: 'Invoice Terms', required: true }}
        name="mediaHostingFee.invoiceTerm"
        orientation="horizontal"
        size="medium"
        disabled={billingDisabled}
        value={values.mediaHostingFee.invoiceTerm}
        onValueChange={value => {
          setFieldValue('mediaHostingFee.invoiceTerm', value);
          setFieldTouched('mediaHostingFee.invoiceTerm', true, false);
        }}
        options={[
          { label: 'Weekly', value: EnumOffsiteInvoiceTerm.Weekly },
          { label: 'Monthly', value: EnumOffsiteInvoiceTerm.Monthly },
        ]}
        validationState={invoiceTermError ? 'error' : 'none'}
        helperText={invoiceTermError}
      />
      <Callout title="Payment term sets due dates & the overdue flag. Invoice term sets the billing cycle." />
    </div>
  );
};

export default OffsiteMediaFeesTerms;
