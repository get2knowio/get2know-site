# Contract: About, Headings and Topics

## About

| Question | Answered by | Used by |
|---|---|---|
| Is there an About, and does it name a founder? | `getAboutLinks()` in `lib/cms/about.ts` | Menu, footer, sitemap |
| Who writes the posts? | `getAuthor()` | The top and the end of a post |
| What is on the page? | `getAboutPage()`, and `getAboutDraft()` for the preview | `AboutView` |

1. Only a published About counts. A change saved as a draft shows in the preview and nowhere else.
2. The page and every link to it come and go in the same update.
3. `getAboutDraft()` is only for the preview, after it has checked that the person is signed in.

## Headings

`headingsIn()` in `lib/rich-text/headings.ts` gives each heading of a text its address. `RichText` writes them, for posts and project write-ups alike, and the list of sections reads the same ones.

An address stays the same while the heading's words do. A page that adds an `id` of its own beside a rich text adds it to the list of taken ones there.

## Topics

`lib/blog/topics.ts` has the four topics. The CMS field and the blog's buttons both use it. A topic's value is its address, so renaming its label is safe and changing its value breaks links and needs a database change.

## Sharing pictures

`writeShareImages()` makes `/media/share/<file>.jpg`, 1200 by 630, for every post whose page names one. The check for unannounced projects knows the address, so a picture that belongs only to a draft still stops the update.
