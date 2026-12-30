# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal blog built with Next.js 14 (App Router) as a monorepo. The main application lives in `apps/site-shell/` with content stored separately in `content/`.

**Key Technologies:** Next.js 14, TypeScript (strict mode), Tailwind CSS on the design tokens in `app/styles/tokens.css`, Jest + Playwright for testing.

## Commands

Run all commands from the root directory:

```bash
npm run dev              # Start dev server (http://localhost:3000)
npm run build            # Production build (includes SEO/merch validation)
npm run lint             # ESLint with --max-warnings=0
npm run format           # Prettier formatting
npm test                 # Run Jest tests
npm run test:watch -w apps/site-shell   # Jest watch mode
npm run test:e2e -w apps/site-shell     # Playwright E2E tests
npm run typecheck -w apps/site-shell    # TypeScript check
```

**Blog content commands:**
```bash
npm run slug:preview -- "content/blog/my-post/index.md"  # Preview URL slug
npm run verify-slugs                                      # Verify slug manifest
npm run slug:update-manifest                              # Update manifest after adding posts
```

## Architecture

### Monorepo Structure
- `apps/site-shell/` - Main Next.js application (npm workspace)
- `content/` - Blog posts, images, merchandise data, projects.json
- `specs/` - Architecture decision records (001-011)
- `docs/` - Content authoring guides

### Content Pipeline
Blog posts use folder-based slugs: `content/blog/{slug}/index.md` → `/blog/{slug}`

The MDX pipeline (`lib/mdx/`) handles:
- Frontmatter parsing with Zod validation (`parser.ts`, `validator.ts`)
- Hero image processing with blur placeholders (`image-loader.ts`)

### Key Lib Modules
- `lib/mdx/loader.ts` - Post loading and index generation
- `lib/seo/` - SEO metadata generation
- `lib/merch/` - Merchandise data loading
- `lib/blog/`, `lib/about/` - What the blog, a post and About show, from CMS entries. About's links in the menu and footer come and go with it
- `lib/rich-text/headings.ts` - The address of every heading in a post or write-up
- `lib/projects/` - What the Projects page and a project's page show, from CMS entries, and the facts read from GitHub
- `lib/design/project-palette.ts` - The ten project colors
- `lib/home/band.ts` - What the homepage's band shows, from CMS entries
- `lib/cms/public-artwork.ts` - How a published project's logo and screenshot reach the site

### Component Organization
- `components/ui/` - Shared parts, one each: logo, heading, button, card, badge, code, diagram, rich text
- `components/site/` - The frame around every page: menu, theme button, footer
- `components/home/` - The homepage
- `components/blog/`, `components/blog-post/`, `components/projects/`, `components/about/` - What is on each kind of page
- `components/admin/` - The CMS's own screens, which have their own styles

### Design
- `app/styles/tokens.css` is the only place a color is written. Tailwind's own palette is off.
- `app/globals.css` styles the shared parts (`g2k-`) and the page layouts (`site-`).
- `get2know/DESIGN_SYSTEM.md` has the rules. `tests/unit/design-tokens.test.ts` checks most of them.

## Important Notes

- **Use npm, not yarn.** Remove `yarn.lock` if it appears.
- Use absolute imports with `@/` prefix for site-shell code.
- Frontmatter requires: `title`, `date` (YYYY-MM-DD format). Optional: `description`, `hero`, `tags`.
- The slug manifest at `specs/004-preserve-slugs/slug-manifest.json` must be updated when adding posts.

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
`specs/019-blog-about/plan.md` (active feature: the blog, posts and About, step 7
of the redesign, on the `redesign` branch until launch. The Projects pages are in
`specs/018-projects/plan.md`, the project colors are in
`specs/017-homepage/plan.md`, and the look is in `specs/016-new-look/plan.md`. The CMS it is built from is in `specs/012-payload-cms-migration/plan.md`).
<!-- SPECKIT END -->
