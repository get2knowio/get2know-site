/**
 * compact-jws.ts (#65) — the pure half of the auth-noise guard.
 *
 * Kept free of Payload imports so it is testable in isolation; the strategy
 * wrapper that uses it lives in oauth-token-noise.ts.
 */

/**
 * A compact JWS is three non-empty base64url segments. Deliberately a shape
 * check and nothing more — anything well-formed still goes to the real
 * strategy, so an expired or wrongly-signed token is handled exactly as before.
 */
const COMPACT_JWS = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export function isCompactJws(token: string): boolean {
  return COMPACT_JWS.test(token);
}

export interface ThrottleDecision {
  emit: boolean;
  /** How many events were swallowed since the last emitted one. */
  suppressed: number;
}

/**
 * Emit at most one line per interval, carrying the count of what it stands in
 * for. A misbehaving client should cost the log one line a minute, not one
 * line per request — that is how this became a diagnosis problem.
 */
export function createNoiseThrottle(intervalMs: number): (now: number) => ThrottleDecision {
  let lastEmittedAt: number | null = null;
  let suppressed = 0;

  return (now: number): ThrottleDecision => {
    if (lastEmittedAt !== null && now - lastEmittedAt < intervalMs) {
      suppressed += 1;
      return { emit: false, suppressed };
    }
    const decision: ThrottleDecision = { emit: true, suppressed };
    lastEmittedAt = now;
    suppressed = 0;
    return decision;
  };
}

/** Where the token came from — the single most useful field for tracing it. */
export function credentialSource(headers: Request['headers']): 'bearer' | 'jwt-header' | 'cookie' {
  const authorization = headers.get('Authorization');
  if (authorization?.startsWith('Bearer ')) return 'bearer';
  if (authorization?.startsWith('JWT ')) return 'jwt-header';
  return 'cookie';
}

export function describeIgnoredCredential(
  headers: Request['headers'],
  suppressed: number,
  strategyName: string,
): string {
  const parts = [
    `[auth] ignoring a non-JWT credential on the ${strategyName} strategy`,
    `source=${credentialSource(headers)}`,
    `ua=${headers.get('User-Agent') ?? 'unknown'}`,
  ];
  if (suppressed > 0) parts.push(`(${suppressed} similar suppressed since the last line)`);
  return parts.join(' ');
}
