/** Plain labels, like a project's technologies. Not a status: see LifecycleBadge. */
export function TagList({ tags }: { tags: readonly string[] }) {
  return (
    <span className="g2k-tags">
      {tags.map((tag) => (
        <span key={tag} className="g2k-tag meta">
          {tag}
        </span>
      ))}
    </span>
  );
}
