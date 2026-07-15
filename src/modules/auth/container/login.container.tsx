import { useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { useSelector } from 'react-redux';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '@/lib/material-ui';
import { AUTH_PROVIDER, ROUTE_REFS } from '@/common/constants';
import environments from '@/common/environments';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { IRootState } from '@/redux/reducers';
import styles from '../styles/login.module.scss';
import LoginForm from '../components/login-form.component';
import AuthentikEmbeddedForm from '../components/authentik-embedded-form.component';

const Login = () => {
  const router = useRouter();
  const { client, loginPageConfig } = useConfigs();
  const { loader } = useSelector((state: IRootState) => state.common);
  const loginRef = useRef<HTMLDivElement | null>(null);

  const nextUrl = typeof router.query.next === 'string' ? router.query.next : undefined;

  // Redirect-flow login (auth0 / non-embedded authentik).
  const handleRedirectLogin = () => {
    const provider = environments.AUTH_PROVIDER as keyof typeof ROUTE_REFS;
    const route = ROUTE_REFS[provider];
    router.push(route.login);
  };

  const renderWelcomeHeader = () => (
    <div className={styles.header}>
      <Typography fontSize="x3l" fontWeight="Semibold" fontFamily="Inter" color={carterColors['text-900']}>
        Welcome back.
      </Typography>
      <Typography
        fontSize="sm"
        fontWeight="Regular"
        fontFamily="Roboto"
        color={carterColors['text-800']}
        lineHeight="20px"
      >
        Sign in to continue to your unified OS for commerce media.
      </Typography>
    </div>
  );

  // Landing block for redirect-based providers (auth0 / non-embedded authentik).
  const renderRedirectLanding = (label: string, helper: string) => (
    <div className={styles.formBlock} data-testid="login-provider-landing">
      {renderWelcomeHeader()}
      <Typography
        fontSize="xs"
        fontWeight="Regular"
        fontFamily="Roboto"
        color={carterColors['text-800']}
        lineHeight="16px"
      >
        {helper}
      </Typography>
      <Button
        label={label}
        icon={<ArrowRight size={18} aria-hidden />}
        iconPosition="right"
        onClick={handleRedirectLogin}
        className={styles.submit}
        data-testid="login-provider-button"
      />
      <div className={styles.troubleRow}>
        <Typography fontSize="xs" fontWeight="Regular" fontFamily="Roboto" color={carterColors['text-800']}>
          Trouble signing in?
        </Typography>
        <Link href={client?.website ?? '#'} className={styles.getHelp}>
          <Typography fontSize="xs" fontWeight="Medium" fontFamily="Roboto" color={carterColors['brand-400']}>
            Get help
          </Typography>
        </Link>
      </div>
    </div>
  );

  // The three swappable right-panel forms. All share the layout below.
  const renderForm = () => {
    switch (environments.AUTH_PROVIDER) {
      case AUTH_PROVIDER.authentik:
        // Embedded flow owns its own headings (landing + per-stage).
        if (environments.AUTHENTIK_EMBEDDED_LOGIN) {
          return <AuthentikEmbeddedForm nextUrl={nextUrl} />;
        }
        return renderRedirectLanding('Sign in with Authentik', "You'll be redirected to your identity provider.");

      case AUTH_PROVIDER.auth0:
        return renderRedirectLanding('Login with Auth0', "You'll be redirected to Auth0.");

      case AUTH_PROVIDER.rmn:
      default:
        return (
          <div className={styles.formBlock}>
            {renderWelcomeHeader()}
            <LoginForm />
          </div>
        );
    }
  };

  return (
    <div className={styles.pageContainer}>
      <Head>
        <title>{`${!loader ? client?.name : ''} Advertising Login`}</title>
      </Head>

      {/* Left brand panel — identical across providers */}
      <div className={styles.leftContainer}>
        <div className={styles.brandHeadlineRow}>
          {/* 48px headline + Instrument Serif aren't expressible via the DSL
              Typography token scale / fontFamily — kept as styled text. */}
          {loader ? (
            <>
              <div className={styles.brandHeadline}>
                <Skeleton variant="rounded" width={240} height={48} />
                <Skeleton variant="rounded" width={320} height={48} style={{ marginTop: '8px' }} />
              </div>
              <div className={styles.brandTagline}>
                <div className={styles.brandTaglineSkeleton}>
                  <Skeleton variant="rounded" width="100%" height={20} />
                  <Skeleton variant="rounded" width="85%" height={20} />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className={styles.brandHeadline}>
                <span className={styles.eraLine}>{loginPageConfig?.primaryTitle}</span>
                <span className={styles.startsLine}>{loginPageConfig?.secondaryTitle}</span>
              </div>
              <div className={styles.brandTagline}>
                <Typography
                  fontSize="sm"
                  fontWeight="Regular"
                  fontFamily="Roboto"
                  color={carterColors['text-800']}
                  lineHeight="20px"
                >
                  {loginPageConfig?.description ?? ''}
                </Typography>
              </div>
            </>
          )}
        </div>
        {client?.appSnapshotImage && (
          <div className={styles.previewWrap}>
            <img src={client.appSnapshotImage} alt="Dashboard preview" />
          </div>
        )}
      </div>

      {/* Right panel — chrome (top bar + footer) with the swappable form */}
      <div className={styles.rightContainer} ref={loginRef}>
        <div className={styles.topBar}>
          {client?.logo && <img className={styles.logo} src={client.logo} alt={`${client?.name} logo`} />}
          <div className={styles.topBarRight}>
            <Typography fontSize="xs" fontWeight="Regular" fontFamily="Inter" color={carterColors['text-800']}>
              New here?
            </Typography>
            <Link href={client?.website ?? '#'} className={styles.topLink}>
              <Typography fontSize="xs" fontWeight="Medium" fontFamily="Roboto" color={carterColors['brand-600']}>
                Book a Demo
              </Typography>
              <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
        </div>

        <div className={styles.formArea}>
          <div className={styles.formInner}>{renderForm()}</div>
        </div>

        <div className={styles.footer}>
          <Typography fontSize="xs" fontWeight="Regular" fontFamily="Inter" color={carterColors['text-800']}>
            © {new Date().getFullYear()} {client?.name || 'Carter'}, Inc. • SOC 2 Type II · GDPR · SSO/SAML
          </Typography>
          <div className={styles.footerLinks}>
            <Link href={client?.privacyPolicy ?? '#'} className={styles.footerLink}>
              <Typography fontSize="xs" fontWeight="Medium" fontFamily="Roboto" color={carterColors['text-800']}>
                Privacy
              </Typography>
            </Link>
            <Link href={client?.termsAndCondition ?? '#'} className={styles.footerLink}>
              <Typography fontSize="xs" fontWeight="Medium" fontFamily="Roboto" color={carterColors['text-800']}>
                Terms
              </Typography>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
