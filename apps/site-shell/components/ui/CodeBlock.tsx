export interface CodeBlockProps {
  code: string;
  language?: string;
  /** Shown in a bar above the code, like a file name. */
  title?: string;
}

/**
 * Code or a terminal, dark in both themes. Long lines scroll inside the block,
 * and it takes focus so they can be scrolled with the keyboard too.
 */
export function CodeBlock({ code, language, title }: CodeBlockProps) {
  return (
    <div className="g2k-terminal" data-theme="dark">
      {title ? <p className="g2k-terminal__bar meta">{title}</p> : null}
      <pre className="g2k-terminal__body code" tabIndex={0} role="region" aria-label={title ?? 'Code'}>
        <code {...(language ? { className: `language-${language}` } : {})}>{code}</code>
      </pre>
    </div>
  );
}
