import type { Block } from 'payload';

/**
 * In-body fenced-code block (FR-015) — maps to the site's MDX-era ``` fences.
 *
 * Why a block and not a Lexical `code` node: this version of
 * @payloadcms/richtext-lexical ships no block-level code feature (only
 * InlineCodeFeature), so a fenced block has no native node to serialize into.
 * Markdown fences round-tripped through `convertMarkdownToLexical` therefore
 * degrade into a paragraph whose text still contains the literal ``` markers,
 * with the indentation collapsed. BlocksFeature is the supported extension
 * point, so the code lives here as a plain `code` string and is rendered in a
 * <pre> — preserving whitespace exactly.
 */
export const CodeBlock: Block = {
  slug: 'code',
  interfaceName: 'CodeBlock',
  fields: [
    {
      name: 'language',
      type: 'text',
      admin: {
        description:
          'Info string from the opening fence (e.g. `json`, `bash`). Blank for a bare fence.',
      },
    },
    {
      name: 'code',
      type: 'textarea',
      required: true,
      admin: { description: 'Raw source. Rendered verbatim — whitespace is preserved.' },
    },
  ],
};
