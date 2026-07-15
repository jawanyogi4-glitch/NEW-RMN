/**
 * Embedded authentik login form.
 *
 * Drives a stage-by-stage state machine against /api/authentik/flow/{init,submit,finalize}.
 * Supported stages (v1):
 *   - ak-stage-identification          (email / username)
 *   - ak-stage-password                (password)
 *   - ak-stage-authenticator-validate  (TOTP only — falls back to OAuth redirect for other MFA types)
 *   - xak-flow-redirect                (terminal — calls /finalize, shows the "You're in!" screen)
 *
 * For any unsupported stage the component falls back to the existing
 * /api/authentik/login OAuth redirect, so users with WebAuthn / SMS / push
 * MFA, recovery flows, or consent screens aren't blocked.
 *
 * Visual design: Carter-Unified Figma "Login Page" (node 11044:9440).
 */
import { useCallback, useRef, useState } from 'react';
import { Button, CarterInput, carterColors, Typography } from 'shyftlabs-dsl';
import { ArrowRight, EyeIcon, EyeOffIcon } from 'lucide-react';
import environments from '@/common/environments';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import logger from '@/common/logger';
import styles from '../styles/authentik-embedded-form.module.scss';

// ---- Authentik stage response shape (subset we care about) ------------------

type StageBase = {
  component: string;
  flow_info?: { title?: string };
  response_errors?: Record<string, Array<{ string?: string; code?: string }>>;
  pending_user?: string;
  pending_user_avatar?: string;
};

type DeviceChallenge = {
  device_class: string; // 'totp' | 'webauthn' | 'sms' | 'email' | 'duo' | 'static' | …
  device_uid?: string;
  challenge?: unknown;
};

type AuthenticatorValidateStage = StageBase & {
  component: 'ak-stage-authenticator-validate';
  device_challenges?: DeviceChallenge[];
};

const SUPPORTED_COMPONENTS = new Set([
  'ak-stage-identification',
  'ak-stage-password',
  'ak-stage-authenticator-validate',
  'ak-stage-email', // recovery: "check your email" confirmation
  'xak-flow-redirect',
]);

type FlowMode = 'authentication' | 'recovery';

const recoverySlug = environments.AUTHENTIK_RECOVERY_FLOW_SLUG || '';
const recoveryEnabled = !!recoverySlug;

// ---- Helpers ----------------------------------------------------------------

const basePath = environments.BASE_PATH || '';

function api(path: string): string {
  return `${basePath}${path}`;
}

function fallbackToOAuth(): void {
  window.location.href = api('/api/authentik/login');
}

// Recovery can't fall back to the OAuth login — send the user to authentik's
// hosted recovery flow instead.
function fallbackToRecovery(): void {
  window.location.href = `${environments.AUTHENTIK_DOMAIN}/if/flow/${recoverySlug}/`;
}

function firstError(errors?: StageBase['response_errors']): string | null {
  if (!errors) return null;
  const order = ['non_field_errors', ...Object.keys(errors).filter(k => k !== 'non_field_errors')];
  for (const key of order) {
    const arr = errors[key];
    if (arr?.length) {
      const msg = arr[0]?.string;
      if (msg) return msg;
    }
  }
  return null;
}

function initialsFrom(identifier: string): string {
  const local = (identifier.split('@')[0] || identifier).replace(/[^a-zA-Z0-9]/g, '');
  return (local.slice(0, 2) || '?').toUpperCase();
}

const ArrowEnd = <ArrowRight size={18} aria-hidden />;

// ---- Component --------------------------------------------------------------

type Props = {
  nextUrl?: string;
};

const AuthentikEmbeddedForm = ({ nextUrl }: Props) => {
  const { client } = useConfigs();
  const appName = client?.name ? `${client.name} Dashboard` : 'RMN Dashboard';

  const [stage, setStage] = useState<StageBase | null>(null);
  // The flow doesn't auto-start: we open on a "Welcome back" landing screen and
  // only kick off /flow/init when the user clicks "Sign in with Authentik".
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Per-stage inputs
  const [uid, setUid] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  // Persisted across stages for the user chip (avatar + email + "Not you?").
  const [identifier, setIdentifier] = useState('');
  // Which authentik flow we're running: login vs forgot-password.
  const [mode, setMode] = useState<FlowMode>('authentication');

  const finalizingRef = useRef(false);
  // Ref mirror of `mode` so async callbacks (440 retry) read the current value.
  const modeRef = useRef<FlowMode>('authentication');

  const modeFallback = (m: FlowMode) => (m === 'recovery' ? fallbackToRecovery() : fallbackToOAuth());

  // ---- Start / restart a flow -----------------------------------------------
  // Drives the landing "Sign in with Authentik" button, the in-flow "Not you?" /
  // "Sign in as someone else" links (authentication), and "Forgot Password ?"
  // (recovery). Always lands on the flow's first stage (identification).
  const startFlow = useCallback(
    async (flow: FlowMode = 'authentication') => {
      finalizingRef.current = false;
      modeRef.current = flow;
      setMode(flow);
      setStarted(true);
      setStage(null);
      setLoading(true);
      setError(null);
      setIdentifier('');
      setUid('');
      try {
        const res = await fetch(api('/api/authentik/flow/init'), {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nextUrl: nextUrl ?? null, flow }),
        });
        if (!res.ok) {
          modeFallback(flow);
          return;
        }
        handleStageRef.current?.(await res.json());
      } catch (err) {
        logger.error(err);
        modeFallback(flow);
      }
    },
    [nextUrl],
  );

  // ---- Stage transition handler ---------------------------------------------
  const handleStage = useCallback((data: StageBase) => {
    setError(firstError(data.response_errors));

    if (data.component === 'xak-flow-redirect') {
      if (finalizingRef.current) return;
      finalizingRef.current = true;
      setStage(data);
      setLoading(false);
      void (async () => {
        try {
          const res = await fetch(api('/api/authentik/flow/finalize'), {
            method: 'POST',
            credentials: 'include',
          });
          if (!res.ok) {
            logger.error(`Finalize failed with ${res.status}`);
            fallbackToOAuth();
            return;
          }
          const body = (await res.json()) as { ok?: boolean; nextUrl?: string };
          // finalize returns the app base (<url>/app) when there's no deep-link;
          // basePath is the client-side fallback so we never land outside /app.
          window.location.href = body.nextUrl || basePath || '/';
        } catch (err) {
          logger.error(err);
          fallbackToOAuth();
        }
      })();
      return;
    }

    if (!SUPPORTED_COMPONENTS.has(data.component)) {
      modeFallback(modeRef.current);
      return;
    }

    if (data.component === 'ak-stage-authenticator-validate') {
      const challenges = (data as AuthenticatorValidateStage).device_challenges || [];
      const hasTotp = challenges.some(c => c.device_class === 'totp');
      if (!hasTotp) {
        fallbackToOAuth();
        return;
      }
    }

    // Reset per-stage inputs when moving to a new stage
    setPassword('');
    setCode('');
    setShowPassword(false);
    setStage(data);
    setLoading(false);
  }, []);

  // Keep a ref so restartFlow (defined first) can call the latest handler.
  const handleStageRef = useRef(handleStage);
  handleStageRef.current = handleStage;

  // ---- Submit current stage -------------------------------------------------
  const submit = useCallback(
    async (payload: Record<string, unknown>) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(api('/api/authentik/flow/submit'), {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.status === 440) {
          // Flow expired — restart in the same mode (login or recovery).
          await startFlow(modeRef.current);
          return;
        }
        if (!res.ok) {
          setError('Something went wrong. Please try again.');
          setLoading(false);
          return;
        }
        handleStage((await res.json()) as StageBase);
      } catch (err) {
        logger.error(err);
        setError('Network error. Please try again.');
        setLoading(false);
      }
    },
    [handleStage, startFlow],
  );

  // ---- Sub-renderers --------------------------------------------------------
  const renderUserChip = () => {
    const email = identifier || stage?.pending_user || '';
    if (!email) return null;
    return (
      <div className={styles.userChip} data-testid="authentik-user-chip">
        <span className={styles.avatar} aria-hidden>
          {initialsFrom(email)}
        </span>
        <span className={styles.chipEmail}>
          <Typography variant="body-regular">{email}</Typography>
        </span>
        <button
          type="button"
          className={styles.inlineLink}
          onClick={() => void startFlow('authentication')}
          data-testid="authentik-not-you"
        >
          <Typography fontSize="sm" fontWeight="Regular" fontFamily="Roboto" color={carterColors['light-blue']}>
            Not you?
          </Typography>
        </button>
      </div>
    );
  };

  const renderHeader = (title: string, subtitle?: string) => (
    <div className={styles.header}>
      <Typography fontSize="x3l" fontWeight="Semibold" fontFamily="Inter" color={carterColors['text-900']}>
        {title}
      </Typography>
      {subtitle ? (
        <Typography
          fontSize="sm"
          fontWeight="Regular"
          fontFamily="Roboto"
          color={carterColors['text-800']}
          lineHeight="20px"
        >
          {subtitle}
        </Typography>
      ) : null}
    </div>
  );

  // ---- Render ---------------------------------------------------------------
  // Landing screen: the entry point before the embedded flow begins.
  if (!started && !stage) {
    return (
      <div className={styles.container} data-testid="authentik-stage-landing">
        {renderHeader('Welcome back.', 'Sign in to continue to your unified OS for commerce media.')}
        <Typography
          fontSize="xs"
          fontWeight="Regular"
          fontFamily="Roboto"
          color={carterColors['text-800']}
          lineHeight="16px"
        >
          You&apos;ll be securely signed in with your identity provider.
        </Typography>
        <Button
          label="Sign in with Authentik"
          icon={ArrowEnd}
          iconPosition="right"
          onClick={() => {
            void startFlow('authentication');
          }}
          data-testid="authentik-landing-signin"
          className={styles.submit}
        />
        <div className={styles.troubleRow}>
          <Typography fontSize="xs" fontWeight="Regular" fontFamily="Roboto" color={carterColors['text-800']}>
            Trouble signing in?
          </Typography>
          <button
            type="button"
            className={styles.getHelp}
            onClick={() => window.open(client?.website ?? '#', '_blank')}
            data-testid="authentik-get-help"
          >
            <Typography fontSize="xs" fontWeight="Medium" fontFamily="Roboto" color={carterColors['brand-400']}>
              Get help
            </Typography>
          </button>
        </div>
      </div>
    );
  }

  if (loading && !stage) {
    return (
      <div className={styles.container} data-testid="authentik-embedded-loading">
        {renderHeader('Loading sign-in…')}
        <div className={styles.progressTrack} aria-hidden>
          <div className={styles.progressBar} />
        </div>
      </div>
    );
  }

  if (!stage) return null;

  switch (stage.component) {
    case 'ak-stage-identification': {
      const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!uid.trim()) {
          setError('Please enter your email or username.');
          return;
        }
        setIdentifier(uid.trim());
        void submit({ component: 'ak-stage-identification', uid_field: uid.trim() });
      };
      return (
        <form className={styles.container} onSubmit={onSubmit} data-testid="authentik-stage-identification">
          {mode === 'recovery'
            ? renderHeader(
                'Password Recovery',
                "Enter the email associated with your account, and we'll send you a link to reset your password.",
              )
            : renderHeader('Welcome to Carter!', `Login to continue to ${appName}.`)}
          <div className={styles.formField}>
            <Typography variant="body-regular">Email or Username</Typography>
            <CarterInput
              type="text"
              placeholder="Enter email or username"
              name="uid_field"
              value={uid}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUid(e.target.value)}
              data-testid="authentik-uid-input"
              autoFocus
              error={!!error}
              errorMessage={error ?? undefined}
            />
          </div>
          <Button
            label="Continue"
            type="submit"
            icon={ArrowEnd}
            iconPosition="right"
            disabled={loading}
            data-testid="authentik-uid-continue"
            className={styles.submit}
          />
        </form>
      );
    }

    case 'ak-stage-password': {
      const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!password) {
          setError('Please enter your password.');
          return;
        }
        void submit({ component: 'ak-stage-password', password });
      };
      return (
        <form className={styles.container} onSubmit={onSubmit} data-testid="authentik-stage-password">
          {renderHeader('Welcome to Carter!')}
          {renderUserChip()}
          <div className={styles.formField}>
            <Typography variant="body-regular">Password *</Typography>
            <CarterInput
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              name="password"
              value={password}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
              data-testid="authentik-password-input"
              autoFocus
              iconProps={{
                end: [
                  {
                    onAction: () => setShowPassword(v => !v),
                    icon: showPassword ? <EyeIcon /> : <EyeOffIcon />,
                  },
                ],
              }}
              error={!!error}
              errorMessage={error ?? undefined}
            />
          </div>
          <Button
            label="Continue"
            type="submit"
            icon={ArrowEnd}
            iconPosition="right"
            disabled={loading}
            data-testid="authentik-password-continue"
            className={styles.submit}
          />
          <button
            type="button"
            className={`${styles.inlineLink} ${styles.centerLink}`}
            onClick={() => (recoveryEnabled ? void startFlow('recovery') : fallbackToRecovery())}
            data-testid="authentik-forgot-password"
          >
            <Typography fontSize="sm" fontWeight="Regular" fontFamily="Roboto" color={carterColors['light-blue']}>
              Forgot Password ?
            </Typography>
          </button>
        </form>
      );
    }

    case 'ak-stage-authenticator-validate': {
      const challenges = (stage as AuthenticatorValidateStage).device_challenges || [];
      const totpChallenge = challenges.find(c => c.device_class === 'totp');
      const hasOtherMethods = challenges.some(c => c.device_class !== 'totp');
      const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!/^\d{6}$/.test(code)) {
          setError('Enter the 6-digit code from your authenticator app.');
          return;
        }
        void submit({
          component: 'ak-stage-authenticator-validate',
          code,
          selected_challenge: totpChallenge,
        });
      };
      return (
        <form className={styles.container} onSubmit={onSubmit} data-testid="authentik-stage-mfa">
          {renderHeader('Welcome to Carter!')}
          {renderUserChip()}
          <div className={styles.formField}>
            <Typography variant="body-regular">Authentication code *</Typography>
            <CarterInput
              type="text"
              placeholder="Enter authentication code"
              name="code"
              value={code}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              data-testid="authentik-mfa-input"
              autoFocus
              error={!!error}
              errorMessage={error ?? undefined}
            />
            <Typography
              fontSize="xs"
              fontWeight="Regular"
              fontFamily="Roboto"
              color={carterColors['text-800']}
              lineHeight="16px"
            >
              Open your authenticator app to retrieve a one time use code
            </Typography>
          </div>
          <Button
            label="Login"
            type="submit"
            icon={ArrowEnd}
            iconPosition="right"
            disabled={loading}
            data-testid="authentik-mfa-continue"
            className={styles.submit}
          />
          {hasOtherMethods ? (
            <button
              type="button"
              className={`${styles.inlineLink} ${styles.centerLink}`}
              onClick={fallbackToOAuth}
              data-testid="authentik-mfa-other-method"
            >
              <Typography fontSize="sm" fontWeight="Regular" fontFamily="Roboto" color={carterColors['light-blue']}>
                Use a different method
              </Typography>
            </button>
          ) : null}
        </form>
      );
    }

    case 'ak-stage-email':
      // Recovery: authentik has sent the reset email and the flow is now paused
      // waiting for the user to follow the link. Show a confirmation.
      return (
        <div className={styles.container} data-testid="authentik-stage-email">
          {renderHeader(
            'Check your email',
            identifier
              ? `We've sent a password reset link to ${identifier}. Follow the link to set a new password.`
              : "We've sent you a password reset link. Follow the link to set a new password.",
          )}
          <Typography
            fontSize="xs"
            fontWeight="Regular"
            fontFamily="Roboto"
            color={carterColors['text-800']}
            lineHeight="16px"
          >
            Didn&apos;t get it? Check your spam folder, or try again.
          </Typography>
          <button
            type="button"
            className={styles.inlineLink}
            onClick={() => void startFlow('authentication')}
            data-testid="authentik-back-to-login"
          >
            <Typography fontSize="sm" fontWeight="Regular" fontFamily="Roboto" color={carterColors['light-blue']}>
              Back to login
            </Typography>
          </button>
        </div>
      );

    case 'xak-flow-redirect':
    default:
      // Success / finalizing — "You're in!" with an indeterminate progress bar.
      return (
        <div className={styles.container} data-testid="authentik-embedded-finalizing">
          {renderHeader("You're in!", 'Loading your workspace…')}
          <div className={styles.progressTrack} aria-hidden>
            <div className={styles.progressBar} />
          </div>
          <button
            type="button"
            className={`${styles.inlineLink} ${styles.centerLink}`}
            onClick={() => void startFlow('authentication')}
            data-testid="authentik-sign-in-as-someone-else"
          >
            <Typography fontSize="sm" fontWeight="Regular" fontFamily="Roboto" color={carterColors['light-blue']}>
              Sign in as someone else
            </Typography>
          </button>
        </div>
      );
  }
};

export default AuthentikEmbeddedForm;
