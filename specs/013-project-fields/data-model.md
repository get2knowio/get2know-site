# Data Model: Project Fields in the CMS

Every new field is optional and starts empty unless it says otherwise. Limits are checked on publish.

## Projects

| Field | Type | Rules |
|---|---|---|
| `family` | select | `developer-tools`, `self-hosted-infrastructure`, `applications`. Needed to publish on the homepage |
| `lifecycle` | select | `active`, `preview`, `research`, `deprecated`, `archived`. Labeled "Status" |
| `onHomepage` | checkbox | Off by default. Also decides card size on the Projects page |
| `phrase` | text | Up to 24 characters. Needed to publish on the homepage |
| `color` | select | One of ten names in `lib/design/project-palette.ts`. Needed to publish on the homepage |
| `logo` | Artwork | Kind `logo` only |
| `picture.kind` | select | `screenshot`, `terminal`, `none` |
| `picture.screenshot` | Artwork | Kind `screenshot` only. Kept when the kind changes |
| `picture.terminal` | text | Up to eight lines. Kept when the kind changes |
| `whatItDoes` | group | `heading`, `lead`, up to six `benefits` (`title`, `text`) |
| `howItWorks` | group | `heading`, up to six `steps` (`title`, `text`) |
| `gettingStarted` | group | `heading`, up to six `steps` (`text`), `code` with its spacing kept |
| `repository` | text | `owner/name` |
| `runsOn` | text | |
| `related` | list | Up to three (`project`, `note`), in order. Not itself, not twice. One-way |

Unchanged: `status`, `tier`, `order` and the hero image. The first two and the hero are labeled as for the current site only.

## Posts

| Field | Type | Rules |
|---|---|---|
| `topics` | select, ordered | Up to three of `agentic-engineering`, `trust-by-design`, `building-platforms`, `applied-intelligence` |
| `projects` | Projects, ordered | |

## Artwork (new collection)

| Field | Type | Rules |
|---|---|---|
| file | upload | Logo: SVG or PNG. Screenshot: PNG or WebP. Stored as uploaded |
| `kind` | select | `logo` or `screenshot`. Required |
| `alt` | text | Required for a screenshot |

Read, create, update and delete need a signed-in user.

## What's next (new global, `whats-next`)

`headline` (required), `line`, `linkLabel`, `linkUrl`. Drafts and versions. Starts published.

## About (new global, `about`)

`headline` (required), `introduction`, `belief`, up to eight `principles`, `families` (a title and description for each of the three), `founder` (portrait from Images, name, role, biography, quote, links) and `contact`. Drafts and versions. Starts empty and unpublished.

## Links to something deleted

The database clears the link. An entry's related list drops the empty row at the next save.
