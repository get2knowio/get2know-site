import type { JSX, ReactNode } from 'react';
import React from 'react';

import type { Post, Project } from '@/payload-types';
import { leavesSite } from '@/lib/links';
import { resolveMedia } from '@/lib/cms/media';

import { CodeBlock } from './CodeBlock';
import { ExternalMark } from './ExternalMark';
import { FlowDiagram, type FlowDiagramStep } from './FlowDiagram';

/**
 * Renders the CMS's Lexical rich text: a post's body and a project's details.
 *
 * It emits bare tags inside `.g2k-prose`, which styles them (globals.css). The
 * blocks have a component each: images, code, flow diagrams, and the drawings
 * a page passes in through `drawings` for the `projectDiagram` block.
 */
type LexicalRichText = Post['body'] | Project['details'];
type LexNode = Record<string, unknown> & { type?: string };

export interface RichTextProps {
  data: LexicalRichText | null | undefined;
  /** Open every link in a new tab, whatever its own setting. */
  linksInNewTab?: boolean;
  drawings?: Readonly<Record<string, () => JSX.Element>>;
}

type Options = Omit<RichTextProps, 'data'>;

function textFormat(node: LexNode, content: string): ReactNode {
  const format = typeof node.format === 'number' ? node.format : 0;
  let out: ReactNode = content;
  if (format & 1) out = <strong>{out}</strong>;
  if (format & 2) out = <em>{out}</em>;
  if (format & 8) out = <u>{out}</u>;
  if (format & 4) out = <s>{out}</s>;
  // A short one, like `--quiet`, stays on one line instead of breaking at a dash.
  if (format & 16) {
    out = <code {...(content.length <= 24 ? { className: 'whitespace-nowrap' } : {})}>{out}</code>;
  }
  return out;
}

function renderChildren(children: unknown, keyPrefix: string, options: Options): ReactNode {
  if (!Array.isArray(children)) return null;
  return children.map((child, i) => (
    <React.Fragment key={`${keyPrefix}-${i}`}>
      {renderNode(child as LexNode, `${keyPrefix}-${i}`, options)}
    </React.Fragment>
  ));
}

function ImageBlockView({ fields }: { fields: LexNode }): JSX.Element | null {
  const img = resolveMedia(fields.image as never);
  if (!img) return null;
  const alt = (typeof fields.alt === 'string' && fields.alt) || img.alt;
  const caption = typeof fields.caption === 'string' ? fields.caption : img.caption;
  return (
    <figure>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={img.url}
        alt={alt}
        width={img.width || undefined}
        height={img.height || undefined}
        srcSet={img.srcSet || undefined}
        sizes="(max-width: 720px) 100vw, 680px"
        loading="lazy"
        style={
          img.blurDataURL
            ? { backgroundSize: 'cover', backgroundImage: `url(${img.blurDataURL})` }
            : undefined
        }
      />
      {caption ? <figcaption className="g2k-figcaption caption">{caption}</figcaption> : null}
    </figure>
  );
}

function renderBlock(node: LexNode, key: string, options: Options): ReactNode {
  const fields = (node.fields as LexNode) ?? {};
  switch (fields.blockType) {
    case 'image':
      return <ImageBlockView key={key} fields={fields} />;
    case 'playlistEmbed': {
      const playlistId = typeof fields.playlistId === 'string' ? fields.playlistId : '';
      return <div key={key} data-playlist-embed={playlistId} />;
    }
    case 'code':
      return (
        <CodeBlock
          key={key}
          code={typeof fields.code === 'string' ? fields.code : ''}
          {...(typeof fields.language === 'string' && fields.language ? { language: fields.language } : {})}
        />
      );
    case 'flowDiagram':
      return (
        <FlowDiagram
          key={key}
          steps={Array.isArray(fields.steps) ? (fields.steps as FlowDiagramStep[]) : []}
          accent={typeof fields.accent === 'string' ? fields.accent : null}
          caption={typeof fields.caption === 'string' ? fields.caption : null}
        />
      );
    case 'projectDiagram': {
      const Drawing = typeof fields.component === 'string' ? options.drawings?.[fields.component] : undefined;
      return Drawing ? <Drawing key={key} /> : null;
    }
    default:
      return null;
  }
}

/** The page has its own h1, so one typed in the body becomes an h2 (FR-025). */
function headingTag(tag: unknown): 'h2' | 'h3' | 'h4' | 'h5' | 'h6' {
  return tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6' ? tag : 'h2';
}

function renderNode(node: LexNode, key: string, options: Options): ReactNode {
  switch (node.type) {
    case 'text':
      return textFormat(node, (node.text as string) ?? '');
    case 'linebreak':
      return <br />;
    case 'paragraph':
      return <p>{renderChildren(node.children, key, options)}</p>;
    case 'heading': {
      const Tag = headingTag(node.tag);
      return <Tag>{renderChildren(node.children, key, options)}</Tag>;
    }
    case 'quote':
      return <blockquote>{renderChildren(node.children, key, options)}</blockquote>;
    case 'list': {
      const Tag = node.tag === 'ol' ? 'ol' : 'ul';
      return <Tag>{renderChildren(node.children, key, options)}</Tag>;
    }
    case 'listitem':
      return <li>{renderChildren(node.children, key, options)}</li>;
    case 'link': {
      const fields = (node.fields as LexNode) ?? {};
      const url = typeof fields.url === 'string' ? fields.url : '#';
      const newTab = options.linksInNewTab === true || fields.newTab === true;
      return (
        <a href={url} {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {renderChildren(node.children, key, options)}
          {/* The word joiner keeps the arrow on the same line as the last word. */}
          {leavesSite(url) ? (
            <>
              <span aria-hidden="true">{'\u2060'}</span>
              <ExternalMark newTab={newTab} />
            </>
          ) : null}
        </a>
      );
    }
    case 'horizontalrule':
      return <hr />;
    case 'code':
      // Never written by today's editor; kept for entries imported from MDX.
      return (
        <pre>
          <code>{renderChildren(node.children, key, options)}</code>
        </pre>
      );
    case 'block':
      return renderBlock(node, key, options);
    default:
      // Unknown/container node: render its children if any.
      return node.children ? renderChildren(node.children, key, options) : null;
  }
}

export function RichText({ data, ...options }: RichTextProps): JSX.Element | null {
  const children = data?.root?.children;
  if (!Array.isArray(children)) return null;
  return <div className="g2k-prose">{renderChildren(children, 'lex', options)}</div>;
}
