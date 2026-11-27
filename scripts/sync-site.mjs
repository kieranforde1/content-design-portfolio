#!/usr/bin/env node
// Builds the site pieces that come from the Notion Case studies database:
//   - Related work link text on each Live case study
//   - sitemap.xml (home page and Live case studies only)
// The home page cards are hand-written in index.html and are not built from Notion.
// Notion is the only source. Pass the database rows as JSON; do not commit that file.
//
//   node scripts/sync-site.mjs --rows <rows.json>          build, verify, then write
//   node scripts/sync-site.mjs --rows <rows.json> --check  verify the files as committed, write nothing
//
// Each row needs: "Case study", "Status", "Slug".
// Exit code 1 means the sync was stopped. Nothing is written in that case.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const rowsPath = args[args.indexOf('--rows') + 1];
if (!rowsPath || rowsPath.startsWith('--')) { console.error('Usage: sync-site.mjs --rows <rows.json> [--check]'); process.exit(2); }

const SITE = 'https://kieran-forde.vercel.app';

const read = (f) => readFileSync(join(root, f), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const strip = (s) => unesc(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

const rows = JSON.parse(readFileSync(rowsPath, 'utf8')).map((r) => ({
  title: r['Case study'], status: r['Status'], slug: r['Slug'],
}));
const live = rows.filter((r) => r.status === 'Live');
const liveBySlug = new Map(live.map((r) => [r.slug, r]));

const problems = [];
function diff(label, notion, site) {
  if (notion === site) return;
  let i = 0; while (i < notion.length && notion[i] === site[i]) i++;
  problems.push(`${label}\n  Notion: …${notion.slice(Math.max(0, i - 25), i + 50)}\n  Site:   …${site.slice(Math.max(0, i - 25), i + 50)}`);
}

// ---- related work link text ----
const pages = new Map();
for (const r of live) {
  const f = `${r.slug}.html`;
  const html = read(f);
  const next = html.replace(/<a href="([a-z0-9-]+)\.html"><strong>([\s\S]*?)<\/strong><\/a>/g, (m, slug, text) => {
    const t = liveBySlug.get(slug);
    return t ? `<a href="${slug}.html"><strong>${esc(t.title)}</strong></a>` : m;
  });
  pages.set(f, { html, next });
  if (flag('--check')) {
    for (const m of html.matchAll(/<a href="([a-z0-9-]+)\.html"><strong>([\s\S]*?)<\/strong><\/a>/g)) {
      const t = liveBySlug.get(m[1]);
      if (t) diff(`${f}: Related work link to ${m[1]} differs from Notion title`, t.title, strip(m[2]));
    }
  }
}

if (problems.length) {
  console.error(`\nSync stopped. ${problems.length} difference(s):\n`);
  problems.forEach((p) => console.error('- ' + p + '\n'));
  process.exit(1);
}
if (flag('--check')) { console.log(`OK: Related work links on ${live.length} Live pages match Notion.`); process.exit(0); }

// ---- sitemap: keep the existing order, add newly Live pages at the end ----
let oldMap = ''; try { oldMap = read('sitemap.xml'); } catch {}
const order = [...oldMap.matchAll(/<loc>[^<]*\/([a-z0-9-]+)\.html<\/loc>/g)].map((m) => m[1]);
const sorted = [...live].sort((a, b) => {
  const ia = order.indexOf(a.slug), ib = order.indexOf(b.slug);
  return (ia < 0 ? 1e6 : ia) - (ib < 0 ? 1e6 : ib);
});
const urls = [`${SITE}/`, ...sorted.map((r) => `${SITE}/${r.slug}.html`), `${SITE}/about.html`]; // about.html is not a case study
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;

// ---- write ----
const changed = [];
const put = (f, content, before) => { if (content !== before) { writeFileSync(join(root, f), content); changed.push(f); } };
for (const [f, { html, next }] of pages) put(f, next, html);
put('sitemap.xml', sitemap, oldMap);
console.log(changed.length ? `Updated: ${changed.join(', ')}` : 'Nothing to change.');
console.log(`${live.length} of ${rows.length} case studies Live.`);
