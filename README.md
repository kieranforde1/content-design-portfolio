# Kieran Forde: content design portfolio

This is the source of my live portfolio: https://kieran-forde.vercel.app

A small static site. There is no build step: every page is a plain HTML file with its own styles.

## What is in here

| Path | What it is |
| --- | --- |
| `index.html` | Home page, with one card per case study. The cards are written by hand. |
| `*.html` (other pages) | One page per case study. Each is a standalone file. |
| `images/` | Screenshots as WebP, plus small interactive visuals as HTML files that the pages embed. |
| `quotes.css`, `quotes.js` | Pull-out quotes. |
| `toc.js` | The "On this page" contents list. |
| `feedback.js` | The "Was this case study helpful?" form. It posts to Formspree. |
| `scroll-depth.js` | Counts how far people scroll, with no cookies. It posts to Supabase. |
| `cv/` | The CV as a PDF. |
| `scripts/sync-site.mjs` | Keeps link text and `sitemap.xml` in step with Notion (see below). |

## Where the words come from

The copy for each case study is written in the Case studies database in Notion. Notion is the source of truth for text. A page is copied into its HTML file by hand, with Claude Code, then "Last synced to site" is set in Notion.

`scripts/sync-site.mjs` handles two things only: the link text in each page's "Related work" list, and `sitemap.xml`. It needs a JSON file with one row per case study, each with `"Case study"` (the title), `"Status"` and `"Slug"`. Don't commit that file.

```bash
node scripts/sync-site.mjs --rows rows.json --check   # report differences, change nothing
node scripts/sync-site.mjs --rows rows.json           # write the changes
```

Only rows with Status "Live" are added to the sitemap.

## Working on it

Preview locally:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

- Images are WebP, no wider than 1600px. Screenshots are cropped with the same margin around the content.
- Pages use `<h2 class="section-title">` for each section. `toc.js` builds the contents list from those.
- Pushing to `main` deploys to Vercel. `.vercelignore` keeps scripts and tooling files out of the deploy.
