import { FormikErrors, FormikTouched, getIn } from 'formik';

export const getTouchedFieldError = <T>(
  touched: FormikTouched<T>,
  errors: FormikErrors<T>,
  path: string,
): string | undefined => {
  const errorValue = getIn(errors, path);
  return getIn(touched, path) && typeof errorValue === 'string' ? errorValue : undefined;
};
