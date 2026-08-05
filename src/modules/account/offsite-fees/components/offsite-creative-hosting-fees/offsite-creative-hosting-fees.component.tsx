import { Callout, TextField, Typography } from 'carter-dsl';
import { useFormikContext } from 'formik';
import { OffsiteFeesInput, OffsiteMediaHostingFeeInput } from 'types';
import { getTouchedFieldError } from '@/common/form-helper';
import styles from './offsite-creative-hosting-fees.module.scss';

type HostingFeeField = keyof Pick<
  OffsiteMediaHostingFeeInput,
  'displayCpmFeeDollar' | 'videoCpmFeeDollar' | 'nativeCpmFeeDollar' | 'ctvCpmFeeDollar' | 'audioCpmFeeDollar'
>;

const HOSTING_FEE_ROWS: Array<{ label: string; field: HostingFeeField }> = [
  { label: 'Display', field: 'displayCpmFeeDollar' },
  { label: 'Video', field: 'videoCpmFeeDollar' },
  { label: 'Native Product', field: 'nativeCpmFeeDollar' },
  { label: 'CTV', field: 'ctvCpmFeeDollar' },
  { label: 'Audio', field: 'audioCpmFeeDollar' },
];

interface OffsiteCreativeHostingFeesProps {
  disabled?: boolean;
}

const OffsiteCreativeHostingFees: React.FC<OffsiteCreativeHostingFeesProps> = ({ disabled = false }) => {
  const { getFieldProps, touched, errors } = useFormikContext<OffsiteFeesInput>();

  return (
    <div className={styles.container}>
      <Typography variant="heading-medium" className={styles.title}>
        Creative Hosting Fees · CPM per ad type
      </Typography>

      <div className={styles.hosting_fees_table}>
        <div className={styles.hosting_fees_table_header}>
          <Typography variant="body-medium" className={styles.header_cell}>
            Type
          </Typography>
          <Typography variant="body-medium" className={styles.header_cell_fee}>
            Fee
          </Typography>
        </div>
        {HOSTING_FEE_ROWS.map(row => {
          const fieldPath = `mediaHostingFee.${row.field}`;
          const fieldError = getTouchedFieldError(touched, errors, fieldPath);

          return (
            <div key={row.field} className={styles.hosting_fees_table_row}>
              <Typography variant="body-strong" className={styles.type_cell}>
                {row.label}
              </Typography>
              <div className={styles.fee_cell}>
                <TextField
                  type="number"
                  min={0}
                  disabled={disabled}
                  leadingIcon="$"
                  trailingIcon={
                    <span className={styles.fee_trailing}>
                      <span className={styles.fee_divider} aria-hidden>
                        |
                      </span>
                      <span>CPM</span>
                    </span>
                  }
                  {...getFieldProps(fieldPath)}
                  validationState={fieldError ? 'error' : 'none'}
                  helperText={fieldError || undefined}
                />
              </div>
            </div>
          );
        })}
      </div>
      <Callout title="Charged per 1,000 impressions (CPM) — tier-independent. Invoiced as CPM × impressions ÷ 1,000." />
    </div>
  );
};

export default OffsiteCreativeHostingFees;
