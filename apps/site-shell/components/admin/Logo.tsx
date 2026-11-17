import React from 'react';

/**
 * Login-page logo (admin.components.graphics.Logo).
 *
 * The site's own wordmark, set in the same face as the public header
 * (Righteous, via `--font-g2k-brand`), with one plain line saying what this
 * page is for. Replaces Payload's product logo so the first screen says whose
 * tool this is.
 */
export const Logo = () => (
  <div className="g2k-logo">
    <span className="g2k-logo__wordmark">get2know</span>
    <span className="g2k-logo__line">Sign in to write and publish on get2know.io</span>
  </div>
);
