'use client';

import { useRowLabel } from '@payloadcms/ui';
import React from 'react';

type Props = {
  /** Sibling field whose value names the row, e.g. `tag` or `label`. */
  field: string;
  /** Shown (with the row number) while that field is still empty. */
  fallback: string;
};

/**
 * Array row label (field `admin.components.RowLabel`) that shows the row's own
 * content instead of Payload's "Tag 01", "Link 02". A collapsed list of tags or
 * links is then readable at a glance. Configured per array via `clientProps`.
 */
export const ArrayRowLabel = ({ field, fallback }: Props) => {
  const { data, rowNumber } = useRowLabel<Record<string, unknown>>();
  const value = data?.[field];
  const text = typeof value === 'string' ? value.trim() : '';
  const number = String((rowNumber ?? 0) + 1).padStart(2, '0');
  return <span>{text || `${fallback} ${number}`}</span>;
};
