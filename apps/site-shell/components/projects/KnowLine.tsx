import { LogoWordsOnGround } from '@/components/ui/Logo';

/**
 * "get 2 know your workshop." on a project's color. The page has to draw
 * `LogoWordsShape` once.
 */
export function KnowLine({ phrase, className }: { phrase: string; className: string }) {
  return (
    <p className={className}>
      <span className="sr-only">get to know your {phrase}.</span>
      <span aria-hidden="true">
        <LogoWordsOnGround /> your {phrase}.
      </span>
    </p>
  );
}
