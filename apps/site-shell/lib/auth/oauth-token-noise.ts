/**
 * oauth-token-noise.ts (#65) — stop the `Invalid Compact JWS` stack-trace flood.
 *
 * Payload's `extractJWT` hands EVERY auth strategy whatever sits in the
 * `Authorization: Bearer …` header. The MCP plugin authenticates with opaque
 * per-key API tokens over exactly that header (see plugin-mcp's mcp endpoint),
 * so each MCP call also reaches the `authentik` OIDC strategy, which feeds the
 * key to `jose.jwtVerify` and gets `ERR_JWS_INVALID` — the string is not a
 * `header.payload.signature` triple at all.
 *
 * Payload's own JWT strategy swallows that (`catch (ignore)`), but
 * payload-oauth2's strategy ends in `payload.logger.error(e)`, so every such
 * request emitted a full stack trace: 172 error events / 516 lines in one
 * retained log, burying the one-off warnings that actually mattered.
 *
 * A credential that cannot be a Payload JWT is a client fact, not a server
 * fault. So we short-circuit before `jwtVerify` ever sees it and emit a single
 * rate-limited warning line instead. Auth behaviour is unchanged: the strategy
 * returned `{ user: null }` for these tokens before, and returns it now.
 */
import { extractJWT } from 'payload';
import type { AuthStrategy, AuthStrategyFunctionArgs, Config, Plugin } from 'payload';

import { createNoiseThrottle, describeIgnoredCredential, isCompactJws } from './compact-jws';

export interface QuietForeignTokensOptions {
  /** Strategy to guard — the one payload-oauth2 registers. */
  strategyName: string;
  /** Collection the strategy is attached to. */
  authCollection: string;
  /** Minimum gap between warning lines. */
  warnIntervalMs?: number;
  now?: () => number;
}

export function guardStrategy(
  strategy: AuthStrategy,
  options: Required<Pick<QuietForeignTokensOptions, 'warnIntervalMs' | 'now'>>,
): AuthStrategy {
  const throttle = createNoiseThrottle(options.warnIntervalMs);

  return {
    ...strategy,
    authenticate: (args: AuthStrategyFunctionArgs) => {
      const token = extractJWT({ headers: args.headers, payload: args.payload });

      if (token && !isCompactJws(token)) {
        const { emit, suppressed } = throttle(options.now());
        if (emit) {
          args.payload.logger.warn(
            describeIgnoredCredential(args.headers, suppressed, strategy.name),
          );
        }
        return { user: null };
      }

      return strategy.authenticate(args);
    },
  };
}

/**
 * Config plugin. Must be listed AFTER the OAuth2 plugin, since it wraps the
 * strategy that plugin installs; if the strategy isn't there (plugin disabled,
 * renamed) it is a no-op rather than a build failure.
 */
export const quietForeignBearerTokens =
  (options: QuietForeignTokensOptions): Plugin =>
  (incomingConfig: Config): Config => {
    const {
      strategyName,
      authCollection,
      warnIntervalMs = 60_000,
      now = () => Date.now(),
    } = options;

    if (!incomingConfig.collections) return incomingConfig;

    return {
      ...incomingConfig,
      collections: incomingConfig.collections.map((collection) => {
        if (collection.slug !== authCollection) return collection;
        if (typeof collection.auth !== 'object' || !Array.isArray(collection.auth.strategies)) {
          return collection;
        }

        return {
          ...collection,
          auth: {
            ...collection.auth,
            strategies: collection.auth.strategies.map((strategy) =>
              strategy.name === strategyName
                ? guardStrategy(strategy, { warnIntervalMs, now })
                : strategy,
            ),
          },
        };
      }),
    };
  };
