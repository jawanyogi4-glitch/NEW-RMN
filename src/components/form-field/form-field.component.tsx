import { PropsWithChildren, type ReactNode } from 'react';
import { Typography, carterColors } from 'carter-dsl';
import styles from './form-field.module.scss';

export type FormFieldProps = PropsWithChildren<{
  title: string;
  errorMessage?: ReactNode;
  required?: boolean;
  action?: ReactNode;
  className?: string;
}>;

const FormField = ({ title, errorMessage, required = false, action, className, children }: FormFieldProps) => {
  const containerClassName = [styles.container, className].filter(Boolean).join(' ');

  return (
    <div className={containerClassName}>
      <div className={styles.header}>
        <Typography variant="body-strong" color={carterColors['text-secondary']}>
          {title}
          {required ? ' *' : ''}
        </Typography>
        {action ?? null}
      </div>
      {children}
      {errorMessage ? (
        <Typography variant="label-default" color={carterColors['red-700']} className={styles.error}>
          {errorMessage}
        </Typography>
      ) : null}
    </div>
  );
};

export default FormField;
