import { TextDecoder, TextEncoder } from 'util';

import { hasExternalReferences } from '@/lib/cms/svg-external-references';

// jsdom has neither.
Object.assign(globalThis, { TextDecoder, TextEncoder });

const svg = (body: string, attributes = ''): Uint8Array =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ${attributes}>${body}</svg>`,
  );

describe('hasExternalReferences (spec 013, FR-017)', () => {
  it.each([
    ['plain shapes', '<path d="M0 0h10v10z" fill="#076450"/>'],
    ['a gradient in the same file', '<rect fill="url(#g)"/><use xlink:href="#shape"/>'],
    ['a quoted reference in the same file', `<rect style="fill:url('#g')"/>`],
    ['an embedded picture', '<image href="data:image/png;base64,iVBORw0KGgo="/>'],
    ['its own style rules', '<style>.a{fill:#fff}</style><path class="a"/>'],
  ])('allows %s', (_name, body) => {
    expect(hasExternalReferences(svg(body))).toBe(false);
  });

  it.each([
    ['an outside image', '<image href="https://example.com/a.png"/>'],
    ['an outside image, old style', '<image xlink:href="//example.com/a.png"/>'],
    ['a relative file', '<use href="sprites.svg#a"/>'],
    ['a link to a web page', '<a href="https://example.com"><path/></a>'],
    ['an escaped address', '<image href="&#104;ttps://example.com/a.png"/>'],
    ['an embedded SVG', '<image href="data:image/svg+xml;base64,PHN2Zz4="/>'],
    ['an outside fill', '<rect fill="url(https://example.com/a.svg#g)"/>'],
    ['an outside font', '<style>@font-face{src:url("https://example.com/f.woff2")}</style>'],
    ['an import', '<style>@import "https://example.com/a.css";</style>'],
    ['a CSS escape that hides one', '<style>.a{fill:u\\72l(https://example.com)}</style>'],
  ])('refuses %s', (_name, body) => {
    expect(hasExternalReferences(svg(body))).toBe(true);
  });

  it('refuses a changed base address, and files that are not UTF-8', () => {
    expect(hasExternalReferences(svg('<use href="#a"/>', 'xml:base="https://example.com/"'))).toBe(true);
    expect(hasExternalReferences(Buffer.from('<svg/>', 'utf16le'))).toBe(true);
    expect(hasExternalReferences(Buffer.from('<?xml version="1.0" encoding="UTF-7"?><svg/>'))).toBe(true);
  });
});
