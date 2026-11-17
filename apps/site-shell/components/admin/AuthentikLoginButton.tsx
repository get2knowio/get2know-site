'use client';

import React from 'react';
import { Button } from '@payloadcms/ui/elements/Button';

/**
 * Renders a "Login with Authentik" button on the admin /admin/login page.
 *
 * Payload's `LoginView` skips the built-in `LoginForm` when
 * `auth.disableLocalStrategy` is true (our Users collection in production),
 * so without this component the login page is logo-only. The button is a
 * normal document navigation to the payload-oauth2 authorize endpoint, which
 * 302-redirects to Authentik (see README — prefer a real link over
 * `next/link`/`router.push` for the authorize endpoint).
 *
 * The endpoint path is `/api/{authCollection}/oauth/authorize` — the plugin's
 * default `authorizePath` (`/oauth/authorize`) does NOT include the
 * `strategyName`, so it is `/api/users/oauth/authorize`, not
 * `/api/users/oauth/authentik/authorize` (the latter 404s).
 *
 * This is rendered via `admin.components.afterLogin` in payload.config.ts.
 */
export const AuthentikLoginButton = () => {
  return (
    <Button
      buttonStyle="primary"
      el="anchor"
      url="/api/users/oauth/authorize"
      size="large"
    >
      Login with Authentik
    </Button>
  );
};