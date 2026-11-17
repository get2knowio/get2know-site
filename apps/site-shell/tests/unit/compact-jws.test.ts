import {
  createNoiseThrottle,
  credentialSource,
  describeIgnoredCredential,
  isCompactJws,
} from '@/lib/auth/compact-jws';

/**
 * 172 error events / 516 log lines of `Invalid Compact JWS` in one retained log
 * (#65). Every MCP call carries `Authorization: Bearer <opaque api key>`, which
 * `extractJWT` also hands to the authentik OIDC strategy — where `jwtVerify`
 * threw ERR_JWS_INVALID and payload-oauth2 logged the whole stack. A malformed
 * token is a client error, so it gets one rate-limited line instead.
 */

describe('isCompactJws', () => {
  it('accepts a well-formed compact JWS so real tokens still reach jwtVerify', () => {
    // Header.payload.signature — the shape Payload issues. Expiry and signature
    // validity are jose's business, not ours; we only gate on parseability.
    expect(isCompactJws('eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MX0.c2lnbmF0dXJl')).toBe(true);
    expect(isCompactJws('a.b.c')).toBe(true);
  });

  it('rejects the credentials that produced the flood', () => {
    // An MCP API key: opaque, no dots at all.
    expect(isCompactJws('7f3c1e9a4b8d2c6f5a0e9b7d3c1f8a2e')).toBe(false);
    // An empty string reaches jwtVerify as ERR_JWS_INVALID too.
    expect(isCompactJws('')).toBe(false);
    // Truncated cookie: two segments.
    expect(isCompactJws('eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MX0')).toBe(false);
    // Empty segment.
    expect(isCompactJws('a..c')).toBe(false);
    // Extra segment (JWE-ish, five parts).
    expect(isCompactJws('a.b.c.d.e')).toBe(false);
    // Base64 padding / non-url-safe characters are not compact serialization.
    expect(isCompactJws('a.b.c=')).toBe(false);
    expect(isCompactJws('a.b/c.d')).toBe(false);
  });
});

describe('createNoiseThrottle', () => {
  it('emits once per interval and reports what it swallowed', () => {
    const throttle = createNoiseThrottle(60_000);

    expect(throttle(0)).toEqual({ emit: true, suppressed: 0 });
    expect(throttle(1_000)).toEqual({ emit: false, suppressed: 1 });
    expect(throttle(2_000)).toEqual({ emit: false, suppressed: 2 });

    // A burst of 126 in one hour costs the log one line per minute, not 126
    // stack traces.
    expect(throttle(61_000)).toEqual({ emit: true, suppressed: 2 });
    expect(throttle(61_500)).toEqual({ emit: false, suppressed: 1 });
  });
});

describe('describeIgnoredCredential', () => {
  const headers = (init: Record<string, string>): Headers => new Headers(init);

  it('names where the credential came from', () => {
    expect(credentialSource(headers({ Authorization: 'Bearer abc' }))).toBe('bearer');
    expect(credentialSource(headers({ Authorization: 'JWT abc' }))).toBe('jwt-header');
    expect(credentialSource(headers({}))).toBe('cookie');
  });

  it('is one line carrying what a diagnosis actually needs', () => {
    const line = describeIgnoredCredential(
      headers({ Authorization: 'Bearer opaque-key', 'User-Agent': 'claude-mcp/1.0' }),
      41,
      'authentik',
    );

    expect(line).toContain('authentik');
    expect(line).toContain('source=bearer');
    expect(line).toContain('ua=claude-mcp/1.0');
    expect(line).toContain('41 similar suppressed');
    expect(line.split('\n')).toHaveLength(1);
  });

  it('omits the suppressed count when there is nothing to report', () => {
    expect(describeIgnoredCredential(headers({}), 0, 'authentik')).not.toContain('suppressed');
  });
});
