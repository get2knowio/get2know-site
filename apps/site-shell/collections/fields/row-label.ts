/** Array rows titled by their own content, so a collapsed list is readable. */
export const rowLabel = (field: string, fallback: string) => ({
  RowLabel: {
    path: '/components/admin/ArrayRowLabel',
    exportName: 'ArrayRowLabel',
    clientProps: { field, fallback },
  },
});
