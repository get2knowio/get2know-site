'use client';

import { useFormFields } from '@payloadcms/ui';
import React from 'react';

/**
 * Under "Show on the homepage": opens the homepage with this project's saved
 * draft in it, on its tab (spec 017, FR-023).
 */
export const HomepagePreviewLink = () => {
  const slug = useFormFields(([fields]) => fields.slug?.value);
  if (typeof slug !== 'string' || !slug) return null;
  return (
    <div className="field-type">
      <a href={`/preview/home?tab=${encodeURIComponent(slug)}`} target="_blank" rel="noopener">
        Preview the homepage
      </a>
      <div className="field-description">As it would be with every saved draft published.</div>
    </div>
  );
};
