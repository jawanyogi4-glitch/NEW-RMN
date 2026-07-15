import { useMemo, useState } from 'react';
import { useFormik } from 'formik';
import { useRouter } from 'next/router';
import { CarterCheckbox, carterColors, CarterInput, Typography } from 'shyftlabs-dsl';
import Link from 'next/link';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { loginSchema } from '@/common/schemas.yup';
import Button from '@/components/button/button.component';
import AuthService from '@/services/auth/auth-service';
import ROUTES from '@/common/routes';
import logger from '@/common/logger';
import styles from '../styles/login-form.module.scss';

const LoginForm = () => {
  const { replace } = useRouter();
  const authService = useMemo(() => new AuthService(), []);
  const [isVisible, setIsVisible] = useState(false);
  const { touched, values, errors, handleChange, setFieldTouched, setFieldValue, handleSubmit } = useFormik({
    initialValues: {
      username: '',
      password: '',
      rememberMe: false,
    },
    validationSchema: loginSchema,
    onSubmit: async authRequest => {
      try {
        await authService.manualLogin({ authRequest });
        replace(ROUTES.DASHBOARD);
      } catch (error) {
        logger.error(error);
      }
    },
  });

  // CarterInput has no onBlur passthrough (it owns its own), so mark a field as
  // touched on first keystroke. This keeps each field's validation message
  // scoped to that field — e.g. typing the email won't surface the password
  // error. shouldValidate=false avoids a redundant re-validate (handleChange
  // already validates).
  const handleFieldChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleChange(e);
    setFieldTouched(e.target.name, true, false);
  };
  return (
    <form onSubmit={handleSubmit} className={styles.container}>
      <div className={styles.formField}>
        <Typography variant="body-regular">Email</Typography>
        <CarterInput
          type="text"
          placeholder="Enter your Email"
          name="username"
          onChange={handleFieldChange}
          data-testid="login-credential-input"
          error={touched.username && !!errors.username}
          errorMessage={touched.username ? errors.username : ''}
        />
      </div>
      <div className={styles.formField}>
        <div className={styles.passwordLabel}>
          <Typography variant="body-regular">Password</Typography>
        </div>
        <CarterInput
          placeholder="Enter your password"
          name="password"
          onChange={handleFieldChange}
          data-testid="login-credential-input"
          iconProps={{
            end: [
              {
                onAction: () => setIsVisible(!isVisible),
                icon: isVisible ? <EyeIcon /> : <EyeOffIcon />,
              },
            ],
          }}
          error={touched.password && !!errors.password}
          errorMessage={touched.password ? errors.password : ''}
          type={isVisible ? 'text' : 'password'}
        />
        <div className={styles.passwordLabel}>
          <CarterCheckbox
            label="Remember Me"
            id="remember-me"
            variant="DEFAULT"
            onChange={() => setFieldValue('rememberMe', !values.rememberMe)}
          />
          <Link href={ROUTES.AUTH.FORGOT_PASSWORD} color={carterColors['links-blue']}>
            <Typography fontSize='sm' color={carterColors['links-blue']} variant="subtitle-medium" data-testid="login-forgot-password-link">
              Forgot Password?
            </Typography>
          </Link>
        </div>
      </div>
      <Button title="Log in" variant="primary" type="submit" data-testid="login-submit-button" className={styles.submit_button} />
    </form>
  );
};

export default LoginForm;
