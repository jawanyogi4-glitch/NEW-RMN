import { carterColors, CarterInput, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { useFormikContext } from 'formik';
import { useMemo, useRef } from 'react';
import useUser from '@/contexts/user-data/user-data.hook';
import Field from '@/components/field/field.component';
import { UserFormInput } from '@/modules/users/helper/user-form.helper';
import UsersService from '@/services/users/users.service';
import { CloseIcon } from '@/lib/icons';
import styles from './user-profile-form.module.scss';

interface IUserProfileForm {
  isOnboardingPending: boolean;
}

const UserProfileForm: React.FC<IUserProfileForm> = props => {
  const { isOnboardingPending } = props;
  const { query } = useRouter();
  const { user: loggedInUser, permission: currentPermissions } = useUser();
  const isSameUser = query?.id === loggedInUser?.id;
  const hasFullAccess = currentPermissions?.USER_MANAGEMENT.fullAccess;
  const { values, errors, touched, handleChange, setValues } = useFormikContext<UserFormInput>();
  const isPrefilled = useRef<boolean>(false);
  const userService = useMemo(() => new UsersService(), []);

  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  };

  const validateEmail = async () => {
    if (isValidEmail(values.email)) {
      const response = await userService.userProfileLookUp({ email: values.email });
      if (response?.userProfileLookUp?.firstName || response?.userProfileLookUp?.lastName) {
        isPrefilled.current = true;
        setValues(prev => ({
          ...prev,
          firstName: response?.userProfileLookUp?.firstName ?? '',
          lastName: response?.userProfileLookUp?.lastName ?? '',
        }));
      }
    }
  };

  const handleEmailReset = () => {
    setValues(prev => ({
      ...prev,
      firstName: '',
      lastName: '',
      email: '',
    }));
    isPrefilled.current = false;
  };

  return (
    <div className={styles.container}>
      <Typography variant="subtitle-medium" color={carterColors['text-900']}>
        User Details
      </Typography>
      <div className={styles.row_wrapper}>
        <Field label="Email Address" required className={styles.field}>
          <CarterInput
            data-testid="email"
            id="email"
            type="text"
            disabled={!hasFullAccess || isSameUser || isOnboardingPending}
            placeholder="Enter your email"
            name="email"
            value={values.email}
            onChange={handleChange}
            onBlur={validateEmail}
            {...(isPrefilled.current && {
              disabled: true,
              iconProps: {
                end: [
                  {
                    icon: <CloseIcon size={16} onClick={handleEmailReset} />,
                  },
                ],
              },
            })}
          />
        </Field>
        <Field label="Full Name" className={styles.field}>
          <CarterInput
            data-testid="full-name"
            id="fullName"
            type="text"
            disabled
            placeholder="Auto-filled from first and last name"
            name="fullName"
            value={values.firstName || values.lastName ? `${values.firstName} ${values.lastName}` : ''}
          />
        </Field>
      </div>
      <div className={styles.row_wrapper}>
        <Field
          label="First Name"
          required
          className={styles.field}
          errorMessage={touched.firstName && !!errors.firstName ? errors.firstName : ''}
        >
          <CarterInput
            data-testid="firstName"
            id="firstName"
            type="text"
            disabled={!hasFullAccess || isPrefilled.current}
            placeholder="Enter your first name"
            name="firstName"
            value={values.firstName}
            onChange={handleChange}
          />
        </Field>
        <Field
          label="Last Name"
          required
          className={styles.field}
          errorMessage={touched.lastName && !!errors.lastName ? errors.lastName : ''}
        >
          <CarterInput
            data-testid="lastName"
            id="lastName"
            type="text"
            disabled={!hasFullAccess || isPrefilled.current}
            placeholder="Enter your last name"
            name="lastName"
            value={values.lastName}
            onChange={handleChange}
          />
        </Field>
      </div>
      {isPrefilled.current && (
        <Typography variant="caption-regular" color={carterColors['text-300']}>
          Note: Your information has been automatically populated based on the entered email address.
        </Typography>
      )}
    </div>
  );
};

export default UserProfileForm;
