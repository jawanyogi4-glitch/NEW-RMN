import { SectionCard, TextField, Typography, carterColors } from 'carter-dsl';
import { useRouter } from 'next/router';
import { useFormikContext } from 'formik';
import { useMemo, useRef } from 'react';
import useUser from '@/contexts/user-data/user-data.hook';
import UsersService from '@/services/users/users.service';
import { CloseIcon, UserIcon } from '@/lib/icons';
import { getTouchedFieldError } from '@/common/form-helper';
import { UserFormInput } from '../../helper/user-form.helper';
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

  const firstNameError = getTouchedFieldError(touched, errors, 'firstName');
  const lastNameError = getTouchedFieldError(touched, errors, 'lastName');
  const emailError = getTouchedFieldError(touched, errors, 'email');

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
    <SectionCard icon={<UserIcon size={24} />} label="User Details">
      <div className={styles.section_fields}>
        <TextField
          data-testid="email"
          id="email"
          name="email"
          type="text"
          disabled={!hasFullAccess || isSameUser || isOnboardingPending || isPrefilled.current}
          placeholder="Enter your email"
          value={values.email}
          onChange={handleChange}
          onBlur={validateEmail}
          label={{ label: 'Email Address', required: true }}
          validationState={emailError ? 'error' : 'none'}
          helperText={emailError}
          trailingIcon={
            isPrefilled.current ? (
              <button type="button" className={styles.clear_email} aria-label="Clear email" onClick={handleEmailReset}>
                <CloseIcon size={16} />
              </button>
            ) : undefined
          }
        />
        <TextField
          data-testid="full-name"
          id="fullName"
          name="fullName"
          type="text"
          disabled
          placeholder="Auto-filled from first and last name"
          value={values.firstName || values.lastName ? `${values.firstName} ${values.lastName}` : ''}
          label={{ label: 'Full Name' }}
        />
        <TextField
          data-testid="firstName"
          id="firstName"
          name="firstName"
          type="text"
          disabled={!hasFullAccess || isPrefilled.current}
          placeholder="Enter your first name"
          value={values.firstName}
          onChange={handleChange}
          label={{ label: 'First Name', required: true }}
          validationState={firstNameError ? 'error' : 'none'}
          helperText={firstNameError}
        />
        <TextField
          data-testid="lastName"
          id="lastName"
          name="lastName"
          type="text"
          disabled={!hasFullAccess || isPrefilled.current}
          placeholder="Enter your last name"
          value={values.lastName}
          onChange={handleChange}
          label={{ label: 'Last Name', required: true }}
          validationState={lastNameError ? 'error' : 'none'}
          helperText={lastNameError}
        />
      </div>
      {isPrefilled.current && (
        <Typography variant="label-default" color={carterColors['text-tertiary']}>
          Note: Your information has been automatically populated based on the entered email address.
        </Typography>
      )}
    </SectionCard>
  );
};

export default UserProfileForm;
