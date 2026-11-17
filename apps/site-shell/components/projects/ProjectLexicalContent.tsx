import type { JSX } from 'react';
import React from 'react';

import type { Project } from '@/payload-types';

import ClimaxFlowDiagram from './ClimaxFlowDiagram';
import MaverickFlowDiagram from './MaverickFlowDiagram';
import MaverickInnovations from './MaverickInnovations';

/**
 * Renders a project's Lexical `details` field with the project's visual
 * treatment (accent headings, feature-card lists, `colorVar` theming) — the
 * Lexical equivalent of the MDX `ProjectDetailContent`, including the embedded
 * diagram blocks (`projectDiagram`) mapped back to their React components.
 */
type LexicalRichText = Project['details'];
type LexNode = Record<string, unknown> & { type?: string };

const DIAGRAMS: Record<string, (props: { colorVar: string }) => JSX.Element> = {
  ClimaxFlowDiagram,
  MaverickFlowDiagram,
  MaverickInnovations,
};

function textFormat(node: LexNode, content: React.ReactNode, colorVar: string): React.ReactNode {
  const format = typeof node.format === 'number' ? node.format : 0;
  let out = content;
  if (format & 1) {
    out = (
      <strong className="font-semibold" style={{ color: `hsl(var(--${colorVar}))` }}>
        {out}
      </strong>
    );
  }
  if (format & 2) out = <em>{out}</em>;
  if (format & 8) out = <u>{out}</u>;
  if (format & 4) out = <s>{out}</s>;
  if (format & 16) {
    out = (
      <code
        className="rounded px-1.5 py-0.5 font-mono text-sm"
        style={{
          backgroundColor: `hsl(var(--${colorVar}) / 0.1)`,
          color: `hsl(var(--${colorVar}))`,
          border: `1px solid hsl(var(--${colorVar}) / 0.2)`,
        }}
      >
        {out}
      </code>
    );
  }
  return out;
}

function renderChildren(children: unknown, key: string, colorVar: string): React.ReactNode {
  if (!Array.isArray(children)) return null;
  return children.map((child, i) => (
    <React.Fragment key={`${key}-${i}`}>
      {renderNode(child as LexNode, `${key}-${i}`, colorVar)}
    </React.Fragment>
  ));
}

const CODE_PRE_CLASS = 'rounded-xl p-4 my-6 overflow-x-auto text-sm font-mono';
const CODE_PRE_STYLE: React.CSSProperties = {
  backgroundColor: 'hsl(var(--g2k-bg-sunken))',
  border: '1.5px solid hsl(var(--g2k-border))',
  boxShadow: 'var(--g2k-shadow-inset-deep)',
};

function renderBlock(node: LexNode, key: string, colorVar: string): React.ReactNode {
  const fields = (node.fields as LexNode) ?? {};
  if (fields.blockType === 'projectDiagram') {
    const name = typeof fields.component === 'string' ? fields.component : '';
    const Diagram = DIAGRAMS[name];
    return Diagram ? <Diagram key={key} colorVar={colorVar} /> : null;
  }
  if (fields.blockType === 'code') {
    // Fenced code arrives as a block (no Lexical code node exists in this
    // richtext version); reuse the same <pre> styling as the `code` node case
    // below so both paths look identical.
    const code = typeof fields.code === 'string' ? fields.code : '';
    const language = typeof fields.language === 'string' ? fields.language : '';
    return (
      <pre key={key} className={CODE_PRE_CLASS} style={CODE_PRE_STYLE}>
        <code {...(language ? { className: `language-${language}` } : {})}>{code}</code>
      </pre>
    );
  }
  return null;
}

function renderNode(node: LexNode, key: string, colorVar: string): React.ReactNode {
  switch (node.type) {
    case 'text':
      return textFormat(node, (node.text as string) ?? '', colorVar);
    case 'linebreak':
      return <br />;
    case 'paragraph':
      return (
        <p className="mb-4 leading-relaxed text-g2k-fg-secondary">
          {renderChildren(node.children, key, colorVar)}
        </p>
      );
    case 'heading': {
      const tag = typeof node.tag === 'string' ? node.tag : 'h2';
      if (tag === 'h2') {
        return (
          <div className="mb-6 mt-12 first:mt-0">
            <div className="flex items-center gap-4">
              <div
                className="h-8 w-1 shrink-0 rounded-full"
                style={{ backgroundColor: `hsl(var(--${colorVar}))` }}
              />
              <h2
                className="font-brand text-2xl tracking-wide md:text-3xl"
                style={{ color: `hsl(var(--${colorVar}))` }}
              >
                {renderChildren(node.children, key, colorVar)}
              </h2>
            </div>
            <div
              className="mt-3 h-px w-full opacity-20"
              style={{ backgroundColor: `hsl(var(--${colorVar}))` }}
            />
          </div>
        );
      }
      const Tag = tag as keyof JSX.IntrinsicElements;
      return (
        <Tag className="mb-4 mt-8 font-brand" style={{ color: `hsl(var(--${colorVar}))` }}>
          {renderChildren(node.children, key, colorVar)}
        </Tag>
      );
    }
    case 'quote':
      return (
        <blockquote
          className="my-4 border-l-4 pl-4 text-g2k-fg-secondary"
          style={{ borderColor: `hsl(var(--${colorVar}) / 0.4)` }}
        >
          {renderChildren(node.children, key, colorVar)}
        </blockquote>
      );
    case 'list': {
      // Unordered lists render as a grid of feature cards (matches MDX styling).
      if (node.tag !== 'ol') {
        return (
          <div className="my-6 grid gap-3">{renderChildren(node.children, key, colorVar)}</div>
        );
      }
      return (
        <ol className="my-4 list-decimal space-y-2 pl-6 text-g2k-fg-secondary">
          {renderChildren(node.children, key, colorVar)}
        </ol>
      );
    }
    case 'listitem':
      return (
        <div
          className="group flex items-start gap-3 rounded-xl p-4 transition-all duration-300 hover:-translate-y-0.5"
          style={{
            backgroundColor: `hsl(var(--g2k-bg-raised))`,
            border: `1.5px solid hsl(var(--g2k-border))`,
            boxShadow: 'var(--g2k-shadow-sm), var(--g2k-shadow-inset)',
          }}
        >
          <div
            className="mt-[0.4rem] h-2 w-2 shrink-0 rounded-full opacity-60 transition-opacity group-hover:opacity-100"
            style={{ backgroundColor: `hsl(var(--${colorVar}))` }}
          />
          <div className="leading-relaxed text-g2k-fg-secondary">
            {renderChildren(node.children, key, colorVar)}
          </div>
        </div>
      );
    case 'link': {
      const fields = (node.fields as LexNode) ?? {};
      const url = typeof fields.url === 'string' ? fields.url : '#';
      return (
        <a
          href={url}
          className="font-medium transition-colors hover:underline"
          style={{ color: `hsl(var(--${colorVar}))` }}
          target="_blank"
          rel="noopener noreferrer"
        >
          {renderChildren(node.children, key, colorVar)}
        </a>
      );
    }
    case 'code':
      return (
        <pre className={CODE_PRE_CLASS} style={CODE_PRE_STYLE}>
          {renderChildren(node.children, key, colorVar)}
        </pre>
      );
    case 'horizontalrule':
      return <hr className="my-8 border-g2k-border" />;
    case 'block':
      return renderBlock(node, key, colorVar);
    default:
      return node.children ? renderChildren(node.children, key, colorVar) : null;
  }
}

export function ProjectLexicalContent({
  data,
  colorVar,
}: {
  data: LexicalRichText | null | undefined;
  colorVar: string;
}): JSX.Element | null {
  const children = data?.root?.children;
  if (!Array.isArray(children)) return null;
  return <div className="relative">{renderChildren(children, 'proj', colorVar)}</div>;
}

export default ProjectLexicalContent;
