import type { JSX } from 'react';
import React from 'react';

import { resolveMedia } from '@/lib/cms/media';
import type { Post } from '@/payload-types';

import { FlowDiagram, type FlowDiagramStep } from './FlowDiagram';

// The generated types express the rich-text body inline on each collection
// rather than as a shared export; `Post['body']` is the Lexical root shape.
type LexicalRichText = Post['body'];

/**
 * Renders a Payload Lexical `body`/`details` field to React (US2 / FR-015).
 * Standard nodes map to the site's existing typography; the registered blocks
 * (Image, PlaylistEmbed, Code, FlowDiagram) map to their MDX-era equivalents.
 * Kept
 * self-contained so it type-checks without a running server; during live
 * integration the Image branch can be swapped for the site's <OptimizedImage>
 * to guarantee identical markup, and PlaylistEmbed for the registry component.
 */

type LexNode = Record<string, unknown> & { type?: string };

function textFormat(node: LexNode, content: React.ReactNode): React.ReactNode {
  const format = typeof node.format === 'number' ? node.format : 0;
  let out = content;
  if (format & 1) out = <strong>{out}</strong>;
  if (format & 2) out = <em>{out}</em>;
  if (format & 8) out = <u>{out}</u>;
  if (format & 4) out = <s>{out}</s>;
  if (format & 16) out = <code>{out}</code>;
  return out;
}

function renderChildren(children: unknown, keyPrefix: string): React.ReactNode {
  if (!Array.isArray(children)) return null;
  return children.map((child, i) => (
    <React.Fragment key={`${keyPrefix}-${i}`}>
      {renderNode(child as LexNode, `${keyPrefix}-${i}`)}
    </React.Fragment>
  ));
}

function ImageBlockView({ fields }: { fields: LexNode }): JSX.Element | null {
  const img = resolveMedia(fields.image as never);
  if (!img) return null;
  const alt = (typeof fields.alt === 'string' && fields.alt) || img.alt;
  const caption = typeof fields.caption === 'string' ? fields.caption : img.caption;
  return (
    <figure className="my-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={img.url}
        alt={alt}
        width={img.width || undefined}
        height={img.height || undefined}
        srcSet={img.srcSet || undefined}
        loading="lazy"
        style={
          img.blurDataURL
            ? { backgroundSize: 'cover', backgroundImage: `url(${img.blurDataURL})` }
            : undefined
        }
      />
      {caption ? (
        <figcaption className="mt-2 text-sm text-muted-foreground">{caption}</figcaption>
      ) : null}
    </figure>
  );
}

function renderBlock(node: LexNode, key: string): React.ReactNode {
  const fields = (node.fields as LexNode) ?? {};
  switch (fields.blockType) {
    case 'image':
      return <ImageBlockView key={key} fields={fields} />;
    case 'playlistEmbed': {
      const playlistId = typeof fields.playlistId === 'string' ? fields.playlistId : '';
      // Swap for the site's registry <PlaylistEmbed> during live integration.
      return <div key={key} data-playlist-embed={playlistId} className="my-6" />;
    }
    case 'code': {
      const code = typeof fields.code === 'string' ? fields.code : '';
      const language = typeof fields.language === 'string' ? fields.language : '';
      // <pre> preserves the source whitespace exactly — the reason this is a
      // block and not a paragraph. Styling matches the MDX-era BlogPre so
      // migrated posts render as they did before.
      return (
        <pre key={key} className="my-4 overflow-x-auto rounded-lg bg-gray-100 p-4 dark:bg-gray-800">
          <code {...(language ? { className: `language-${language}` } : {})}>{code}</code>
        </pre>
      );
    }
    case 'flowDiagram': {
      const steps = Array.isArray(fields.steps) ? (fields.steps as FlowDiagramStep[]) : [];
      return (
        <FlowDiagram
          key={key}
          steps={steps}
          accent={typeof fields.accent === 'string' ? fields.accent : null}
          caption={typeof fields.caption === 'string' ? fields.caption : null}
        />
      );
    }
    default:
      return null;
  }
}

function renderNode(node: LexNode, key: string): React.ReactNode {
  switch (node.type) {
    case 'text':
      return textFormat(node, (node.text as string) ?? '');
    case 'linebreak':
      return <br />;
    case 'paragraph':
      return <p>{renderChildren(node.children, key)}</p>;
    case 'heading': {
      const tag = (typeof node.tag === 'string' ? node.tag : 'h2') as keyof JSX.IntrinsicElements;
      const Tag = tag;
      return <Tag>{renderChildren(node.children, key)}</Tag>;
    }
    case 'quote':
      return <blockquote>{renderChildren(node.children, key)}</blockquote>;
    case 'list': {
      const Tag = node.tag === 'ol' ? 'ol' : 'ul';
      return <Tag>{renderChildren(node.children, key)}</Tag>;
    }
    case 'listitem':
      return <li>{renderChildren(node.children, key)}</li>;
    case 'link': {
      const fields = (node.fields as LexNode) ?? {};
      const url = typeof fields.url === 'string' ? fields.url : '#';
      const newTab = fields.newTab === true;
      return (
        <a href={url} {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {renderChildren(node.children, key)}
        </a>
      );
    }
    case 'horizontalrule':
      return <hr />;
    case 'block':
      return renderBlock(node, key);
    default:
      // Unknown/container node: render its children if any.
      return node.children ? renderChildren(node.children, key) : null;
  }
}

export function LexicalRenderer({
  data,
}: {
  data: LexicalRichText | null | undefined;
}): JSX.Element | null {
  const children = data?.root?.children;
  if (!Array.isArray(children)) return null;
  return <>{renderChildren(children, 'lex')}</>;
}

export default LexicalRenderer;
