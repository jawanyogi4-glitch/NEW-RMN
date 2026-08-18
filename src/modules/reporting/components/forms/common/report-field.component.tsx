import { ReactNode } from 'react';
import { Typography } from 'carter-dsl';
import styles from '../../../styles/forms/common/report-field.module.scss';

interface IReportField {
  label: string;
  children: ReactNode;
  required?: boolean;
  errorMessage?: string;
  /** Associates the label with the wrapped control when it exposes an input id. */
  htmlFor?: string;
  className?: string;
}

/**
 * Gives a non-DSL control the same label, gap and helper-text rhythm as `TextField`
 * and `Select` so it stays on the same baseline when they share a row.
 */
const ReportField: React.FC<IReportField> = props => {
  const { label, children, required, errorMessage, htmlFor, className } = props;

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <Typography as="label" variant="body-strong" htmlFor={htmlFor} className={styles.label}>
        {label}
        {required && <span className={styles.required}>*</span>}
      </Typography>
      {children}
      {errorMessage && (
        <Typography variant="label-small" className={styles.error_text}>
          {errorMessage}
        </Typography>
      )}
    </div>
  );
};

export default ReportField;
