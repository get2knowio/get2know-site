import { ArrowUpRight } from 'lucide-react';

/** The outgoing arrow, and the same thing in words for a screen reader (FR-017). */
export function ExternalMark({ newTab = false }: { newTab?: boolean }) {
  return (
    <>
      <ArrowUpRight aria-hidden="true" strokeWidth={1.5} />
      <span className="sr-only"> ({newTab ? 'opens in a new tab' : 'leaves this site'})</span>
    </>
  );
}
