import React from 'react';

/**
 * Small mark shown at the start of the admin breadcrumb
 * (admin.components.graphics.Icon). Payload gives it an ~18px box, so it is a
 * single "g" in the site's wordmark face on a brass chip, drawn as SVG so it
 * scales to whatever box it is given.
 */
export const Icon = () => (
  <svg aria-label="get2know" className="g2k-icon" role="img" viewBox="0 0 24 24">
    <rect className="g2k-icon__chip" height="24" rx="6" width="24" />
    <text className="g2k-icon__glyph" textAnchor="middle" x="12" y="17.5">
      g
    </text>
  </svg>
);
