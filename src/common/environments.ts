export type ENVIRONMENT = {
  API_BASE_URL: string;
  APP_BASE_URL: string;
  BASE_PATH: string;
  DATA_WEAVER_BASE_URL: string;
  DATA_WEAVER_API_KEY: string;
  APP_ENV?: string;
  BUILD_TAG?: string;
  AUTH0_SECRET?: string;
  AUTH0_BASE_URL?: string;
  AUTH0_ISSUER_BASE_URL?: string;
  AUTH0_CLIENT_ID?: string;
  AUTH0_CLIENT_SECRET?: string;
  AUTH0_AUDIENCE?: string;
  CARTER_CLIENT_ID: string;
  CARTER_TRACKER_URL: string;
  MEDIA_PLANS_EMBED_URL: string;
  TRACKINGS_ENABLED?: boolean;
  ALLOW_INSECURE?: boolean;
  AUTH_PROVIDER?: string;
  BUCKET_URL?: string;
  AUTHENTIK_DOMAIN?: string;
  AUTHENTIK_CLIENT_ID?: string;
  AUTHENTIK_CLIENT_SECRET?: string;
  AUTHENTIK_EMBEDDED_LOGIN?: boolean;
  AUTHENTIK_SKIP_END_SESSION?: boolean;
  AUTHENTIK_RECOVERY_FLOW_SLUG?: string;
  STRIPE_PUBLIC_KEY?: string;
  NAVIOS_USER_API_KEY?: string;
  NAVIOS_CHAT_BASE_URL?: string;
  NAVIOS_CHAT_AGENT_ID?: string;
};

/* Client Side Variables */
const APP_ENV = process.env.NEXT_PUBLIC_APP_ENV || '';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '';
const APP_BASE_URL = process.env.NEXT_PUBLIC_APP_BASE_URL || '';
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';
const BUILD_TAG = process.env.NEXT_PUBLIC_BUILD_TAG || '';

const CARTER_CLIENT_ID = process.env.NEXT_PUBLIC_CARTER_CLIENT_ID || '';
const CARTER_TRACKER_URL = process.env.NEXT_PUBLIC_CARTER_TRACKER_URL || '';
// Carter (Agent Carter) media planning workspace, embedded as an iframe under
// the Campaigns → Media Plans tab. Falls back to the shared demo host.
const MEDIA_PLANS_EMBED_URL =
  process.env.NEXT_PUBLIC_MEDIA_PLANS_EMBED_URL || '';
const TRACKINGS_ENABLED = process.env.NEXT_PUBLIC_TRACKINGS_ENABLED === 'true';
const BUCKET_URL = process.env.NEXT_PUBLIC_BUCKET_URL || '';
const ALLOW_INSECURE = process.env.NEXT_PUBLIC_ALLOW_INSECURE === 'true';
const AUTH_PROVIDER = process.env.NEXT_PUBLIC_AUTH_PROVIDER;
// Embedded login is ON by default; opt out with NEXT_PUBLIC_AUTHENTIK_EMBEDDED_LOGIN=false.
const AUTHENTIK_EMBEDDED_LOGIN = process.env.NEXT_PUBLIC_AUTHENTIK_EMBEDDED_LOGIN !== 'false';
// Logout clears local cookies and goes straight to /login instead of routing
// through authentik's hosted end-session page. ON by default; opt out with
// AUTHENTIK_SKIP_END_SESSION=false.
const AUTHENTIK_SKIP_END_SESSION = process.env.AUTHENTIK_SKIP_END_SESSION !== 'false';
// Authentik recovery (forgot-password) flow slug. Empty => embedded recovery
// disabled and "Forgot Password" falls back to the hosted flow.
const AUTHENTIK_RECOVERY_FLOW_SLUG = process.env.NEXT_PUBLIC_AUTHENTIK_RECOVERY_FLOW_SLUG || 'password-recovery';

/* Server Side Variables */
const AUTH0_SECRET = process.env.AUTH0_SECRET || '';
const AUTH0_BASE_URL = process.env.AUTH0_BASE_URL || '';
const AUTH0_ISSUER_BASE_URL = process.env.AUTH0_ISSUER_BASE_URL || '';
const AUTH0_CLIENT_ID = process.env.AUTH0_CLIENT_ID || '';
const AUTH0_CLIENT_SECRET = process.env.AUTH0_CLIENT_SECRET || '';
const AUTH0_AUDIENCE = process.env.AUTH0_AUDIENCE || '';
const AUTHENTIK_DOMAIN = process.env.AUTHENTIK_DOMAIN || '';
const AUTHENTIK_CLIENT_ID = process.env.AUTHENTIK_CLIENT_ID || '';
const AUTHENTIK_CLIENT_SECRET = process.env.AUTHENTIK_CLIENT_SECRET || '';
const STRIPE_PUBLIC_KEY =
  process.env.STRIPE_PUBLIC_KEY || process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY || '';
const DATA_WEAVER_BASE_URL = process.env.DATA_WEAVER_BASE_URL || '';
const DATA_WEAVER_API_KEY = process.env.DATA_WEAVER_API_KEY || '';
const NAVIOS_USER_API_KEY = process.env.NAVIOS_USER_API_KEY || '';
const NAVIOS_CHAT_BASE_URL = process.env.NAVIOS_CHAT_BASE_URL || '';
const NAVIOS_CHAT_AGENT_ID = process.env.NAVIOS_CHAT_AGENT_ID || '';
const environments: ENVIRONMENT = {
  API_BASE_URL,
  APP_BASE_URL,
  DATA_WEAVER_BASE_URL,
  DATA_WEAVER_API_KEY,
  BASE_PATH,
  BUILD_TAG,
  APP_ENV,
  AUTH0_SECRET,
  AUTH0_BASE_URL,
  AUTH0_ISSUER_BASE_URL,
  AUTH0_CLIENT_ID,
  AUTH0_CLIENT_SECRET,
  AUTH0_AUDIENCE,
  CARTER_CLIENT_ID,
  CARTER_TRACKER_URL,
  MEDIA_PLANS_EMBED_URL,
  TRACKINGS_ENABLED,
  ALLOW_INSECURE,
  AUTH_PROVIDER,
  BUCKET_URL,
  AUTHENTIK_DOMAIN,
  AUTHENTIK_CLIENT_ID,
  AUTHENTIK_CLIENT_SECRET,
  AUTHENTIK_EMBEDDED_LOGIN,
  AUTHENTIK_SKIP_END_SESSION,
  AUTHENTIK_RECOVERY_FLOW_SLUG,
  STRIPE_PUBLIC_KEY,
  NAVIOS_USER_API_KEY,
  NAVIOS_CHAT_BASE_URL,
  NAVIOS_CHAT_AGENT_ID,
};

export default environments;
