/**
 * OAuth `state` may be legacy (plain session JWT) or JSON: `{ "token": "<jwt>", "seatId": "<id>" }`.
 * Returns the raw state for GraphQL and extracted session token / seat for headers and oAuthData.
 */
export type OAuthCallbackStatePayload = {
  /** Raw state value to send as oAuthData.state */
  oauthState: string;
  /** Session bearer from JSON.token or legacy whole state */
  embeddedSessionToken: string | undefined;
  /** Seat id from JSON when using the new state shape */
  embeddedSeatId: string | undefined;
};

function tryParseStateJson(input: string): Pick<OAuthCallbackStatePayload, 'embeddedSessionToken' | 'embeddedSeatId'> | null {
  try {
    const obj = JSON.parse(input) as unknown;
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return null;
    }
    const record = obj as Record<string, unknown>;
    const tokenVal = record.token;
    if (typeof tokenVal !== 'string' || tokenVal.length === 0) {
      return null;
    }
    const seatRaw = record.seatId;
    const embeddedSeatId =
      typeof seatRaw === 'string' && seatRaw.length > 0
        ? seatRaw
        : typeof seatRaw === 'number' && Number.isFinite(seatRaw)
          ? String(seatRaw)
          : undefined;
    return { embeddedSessionToken: tokenVal, embeddedSeatId };
  } catch {
    return null;
  }
}

export function parseOAuthCallbackState(state: string | string[] | undefined): OAuthCallbackStatePayload {
  const raw = Array.isArray(state) ? state[0] : state;
  if (raw == null || raw === '') {
    return { oauthState: '', embeddedSessionToken: undefined, embeddedSeatId: undefined };
  }

  const oauthState = raw;

  const fromRaw = tryParseStateJson(raw);
  if (fromRaw) {
    return { oauthState, ...fromRaw };
  }

  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  if (decoded !== raw) {
    const fromDecoded = tryParseStateJson(decoded);
    if (fromDecoded) {
      return { oauthState, ...fromDecoded };
    }
  }

  return {
    oauthState,
    embeddedSessionToken: raw,
    embeddedSeatId: undefined,
  };
}
