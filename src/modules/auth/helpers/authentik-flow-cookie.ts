/**
 * Encrypted cookie for in-progress authentik flow state.
 *
 * The embedded login flow proxies authentik's flow-executor through our Next API.
 * Authentik issues session cookies on /flow/init that must be replayed on every
 * /flow/submit and on /flow/finalize. We can't store them in the browser (XSS =
 * account takeover) and we can't use an in-memory Map (multi-pod deploys would
 * lose the session across pod boundaries). So we encrypt the session blob and
 * hand it back as an httpOnly cookie — stateless, multi-pod safe.
 *
 * Key derivation: HKDF-SHA256 from AUTHENTIK_CLIENT_SECRET. Reuses the secret
 * that's already shared across all pods, but derives an independent key for
 * encryption (key separation principle — rotating the OAuth secret rotates
 * this key as a side effect, which is acceptable for a 5-minute flow window).
 *
 * Algorithm: AES-256-GCM (authenticated encryption — tampering is detected).
 */
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'crypto';
import environments from '@/common/environments';

export const FLOW_COOKIE_NAME = 'ak_flow';
const TTL_MS = 5 * 60 * 1000; // 5 minutes — flow window
const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // bytes (AES-256)
const IV_LENGTH = 12; // bytes (GCM standard)
const TAG_LENGTH = 16; // bytes (GCM auth tag)
const KEY_SALT = 'rmn-dashboard';
const KEY_INFO = 'authentik-flow-cookie-v1';

let cachedKey: Buffer | null = null;

function getKey(): Buffer {
  if (cachedKey) return cachedKey;
  const ikm = environments.AUTHENTIK_CLIENT_SECRET;
  if (!ikm) {
    throw new Error('AUTHENTIK_CLIENT_SECRET is required for authentik flow cookie encryption');
  }
  // hkdfSync returns ArrayBuffer; wrap as Buffer for downstream APIs.
  const derived = hkdfSync('sha256', ikm, KEY_SALT, KEY_INFO, KEY_LENGTH) as ArrayBuffer;
  cachedKey = Buffer.from(derived);
  return cachedKey;
}

export type FlowState = {
  /** Serialized authentik cookies (name=value; …) to replay on every executor call. */
  authentikSessionCookie: string;
  /** Optional CSRF token captured from authentik response (set if/when needed). */
  csrfToken?: string;
  /** Absolute expiry timestamp (ms since epoch). Defense in depth on top of cookie maxAge. */
  expiresAt: number;
  /** Optional in-app redirect target after successful sign-in (deep-link preservation). */
  nextUrl?: string;
  /**
   * Authentik flow slug this session is executing (authentication vs recovery).
   * Stored so /flow/submit targets the correct executor across the multi-step flow.
   */
  flowSlug?: string;
};

export function sealFlowState(state: Omit<FlowState, 'expiresAt'>): string {
  const payload: FlowState = { ...state, expiresAt: Date.now() + TTL_MS };
  const iv = randomBytes(IV_LENGTH);
  // @types/node 20 disagrees with itself on Buffer vs Uint8Array — the
  // runtime is correct; cast through unknown to silence the noise.
  const cipher = createCipheriv(ALGORITHM, getKey() as unknown as Uint8Array, iv as unknown as Uint8Array);
  const encUpdate = cipher.update(JSON.stringify(payload), 'utf8') as unknown as Uint8Array;
  const encFinal = cipher.final() as unknown as Uint8Array;
  const enc = Buffer.concat([encUpdate, encFinal]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv as unknown as Uint8Array, tag as unknown as Uint8Array, enc as unknown as Uint8Array]).toString('base64url');
}

export function openFlowState(cookieValue: string | null | undefined): FlowState | null {
  if (!cookieValue) return null;
  try {
    const buf = Buffer.from(cookieValue, 'base64url');
    if (buf.length < IV_LENGTH + TAG_LENGTH + 1) return null;
    const iv = buf.subarray(0, IV_LENGTH);
    const tag = buf.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
    const enc = buf.subarray(IV_LENGTH + TAG_LENGTH);
    const decipher = createDecipheriv(ALGORITHM, getKey() as unknown as Uint8Array, iv as unknown as Uint8Array);
    decipher.setAuthTag(tag as unknown as Uint8Array);
    const dec1 = decipher.update(enc as unknown as Uint8Array) as unknown as Uint8Array;
    const dec2 = decipher.final() as unknown as Uint8Array;
    const plain = Buffer.concat([dec1, dec2]).toString('utf8');
    const state = JSON.parse(plain) as FlowState;
    if (typeof state.expiresAt !== 'number' || state.expiresAt < Date.now()) return null;
    return state;
  } catch {
    // Tampered ciphertext, wrong key, malformed payload — all treated the same: reject.
    return null;
  }
}

/**
 * Build a Cookie: header string by reducing an array of Set-Cookie headers.
 * Authentik returns cookies like `authentik_session=abc; Path=/; HttpOnly`; we
 * only keep the name=value pair and discard attributes (we don't honor them
 * since we're server-to-server).
 */
export function serializeSetCookies(setCookies: string[]): string {
  const jar: Record<string, string> = {};
  for (const sc of setCookies) {
    const [pair] = sc.split(';');
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    const name = pair.slice(0, eq).trim();
    const value = pair.slice(eq + 1).trim();
    if (name) jar[name] = value;
  }
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

/**
 * Merge a Cookie: header string with new Set-Cookie entries. Used when
 * authentik rotates session cookies mid-flow.
 */
export function mergeCookieJar(existing: string, setCookies: string[]): string {
  const jar: Record<string, string> = {};
  for (const pair of existing
    .split(';')
    .map(s => s.trim())
    .filter(Boolean)) {
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    jar[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
  }
  for (const sc of setCookies) {
    const [pair] = sc.split(';');
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    const name = pair.slice(0, eq).trim();
    const value = pair.slice(eq + 1).trim();
    if (name) jar[name] = value;
  }
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}
