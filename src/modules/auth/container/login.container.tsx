import { useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { useSelector } from 'react-redux';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import Link from 'next/link';
import { AUTH_PROVIDER, ROUTE_REFS } from '@/common/constants';
import environments from '@/common/environments';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { IRootState } from '@/redux/reducers';
import authLogo from '@/assets/images/auth0-logo-black-and-white 1.png';
import authentikLogo from '@/assets/images/authentik-icon.png';
import styles from '../styles/login.module.scss';
import LoginForm from '../components/login-form.component';

const Login = () => {
  const router = useRouter();
  const { client } = useConfigs();
  const { loader } = useSelector((state: IRootState) => state.common);
  const loginRef = useRef<HTMLDivElement | null>(null);

  const handleLogin = async (e: any) => {
    e.preventDefault();
    const provider = environments.AUTH_PROVIDER as keyof typeof ROUTE_REFS;
    const route = ROUTE_REFS[provider];
    router.push(route.login);
  };

  const renderLogin = () => {
    switch (environments.AUTH_PROVIDER) {
      case AUTH_PROVIDER.auth0:
        return (
          <Button
            label="Sign in with Auth0"
            icon={<img src={authLogo.src} width={18} height={21} alt="Auth0 Logo" />}
            iconPosition="left"
            className={styles.auth0}
            onClick={handleLogin}
          />
        );
      case AUTH_PROVIDER.authentik:
        return (
          <Button
            label="Sign in with Authentik"
            data-testid="login-authentik-button"
            icon={<img src={authentikLogo.src} width={18} height={21} alt="Authentik Logo" />}
            iconPosition="left"
            className={styles.authentik}
            onClick={handleLogin}
          />
        );
      case AUTH_PROVIDER.rmn:
        return <LoginForm />;
    }
  };

  return (
    <div className={styles.pageContainer}>
      <Head>
        <title>{`${!loader ? client?.name : ''} Advertising Login`}</title>
      </Head>
      <div className={styles.leftContainer}>
        <div className={styles.header}>
          {client?.logo && <img src={client?.logo || ''} height={40} width={100} alt="logo" />}
        </div>
        <div className={styles.imageContainer}>
          <img src={client?.appSnapshotImage} alt="Dashboard Image" />
        </div>
      </div>

      <div className={styles.rightContainer} ref={loginRef}>
        <div className={styles.formContainer}>
          <div className={styles.formHeader}>
            {!loader ? (
              <div className={styles.welcomeTitle}>
                <div className={styles.brandIconTitle}>
                  <img src={client?.icon ?? ''} width={50} height={55} alt={`${client?.name} Logo`} />
                  <Typography variant="h1-bold">{client?.tag}</Typography>
                </div>
                <Typography variant="subtitle-regular" color={carterColors['text-600']}>
                  Log-in to track your performance
                </Typography>
              </div>
            ) : (
              <div className={styles.welcomeTitle}>
                <Typography variant="h1-bold" color={carterColors['brand-900']}>
                  Welcome back!
                </Typography>
                <Typography variant="subtitle-regular" color={carterColors['text-600']}>
                  Log-in to track your performance
                </Typography>
              </div>
            )}
          </div>
          <div className={styles.formField}>
            {renderLogin()}
            <Typography variant="body-medium">
              Optimize your retail media campaign today!{' '}
              <Link className={styles.inviteLink} href={client?.website ?? ''}>
                Get in touch
              </Link>
              .
            </Typography>
          </div>

          <div className={styles.formFooter}>
            <Link href={client?.website ?? ''} color={carterColors['links-blue']}>
              <Typography color={carterColors['links-blue']}>Visit Website</Typography>
            </Link>
            <Link href={client?.termsAndCondition ?? ''} color={carterColors['links-blue']}>
              <Typography color={carterColors['links-blue']}>Terms & Conditions</Typography>
            </Link>
            <Link href={client?.privacyPolicy ?? ''} color={carterColors['links-blue']}>
              <Typography color={carterColors['links-blue']}>Privacy Policy</Typography>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
