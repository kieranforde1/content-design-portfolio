#!/usr/bin/env node
// Builds the site pieces that come from the Notion Case studies database:
//   - home page Selected work cards (index.html, between the cards markers)
//   - Related work link text on each Live case study
//   - sitemap.xml (home page and Live case studies only)
// Notion is the only source. Pass the database rows as JSON; do not commit that file.
//
//   node scripts/sync-site.mjs --rows <rows.json>          build, verify, then write
//   node scripts/sync-site.mjs --rows <rows.json> --check  verify the files as committed, write nothing
//
// Each row needs: "Case study", "Area", "Status", "Slug", "Role lens" (JSON string or array), "Short description".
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
const START = '<!-- cards:start (built by scripts/sync-site.mjs from Notion, do not edit by hand) -->';
const END = '<!-- cards:end -->';
const NOTE = `  <div class="coming-soon" role="note">
    <h3 class="coming-title">More case studies are on the way</h3>
    <p>I'm building out the rest of my portfolio, so more case studies will appear here soon.</p>
  </div>`;

const read = (f) => readFileSync(join(root, f), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const strip = (s) => unesc(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
// Only the quote style is normalised; any other difference is reported.
const norm = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

const rows = JSON.parse(readFileSync(rowsPath, 'utf8')).map((r) => ({
  title: r['Case study'], area: r['Area'], status: r['Status'], slug: r['Slug'], short: r['Short description'],
  lens: typeof r['Role lens'] === 'string' ? JSON.parse(r['Role lens'] || '[]') : (r['Role lens'] || []),
}));
const live = rows.filter((r) => r.status === 'Live');
const liveBySlug = new Map(live.map((r) => [r.slug, r]));

// ---- cards ----
const indexHtml = read('index.html');
const existing = [...indexHtml.matchAll(/<article class="project-card">[\s\S]*?<\/article>/g)].map((m) => m[0]);
const cardInfo = (html) => ({
  slug: (html.match(/<a href="([^"]+)\.html" class="project-cta"/) || [])[1],
  cta: (html.match(/class="project-cta">([\s\S]*?)<\/a>/) || [])[1],
  title: strip((html.match(/<h3 class="project-title">([\s\S]*?)<\/h3>/) || [])[1] || ''),
  area: strip((html.match(/<span class="tag">([\s\S]*?)<\/span>/) || [])[1] || ''),
  lens: [...html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => strip(m[1])),
  short: strip((html.match(/<p class="project-desc">([\s\S]*?)<\/p>/) || [])[1] || ''),
});
const old = new Map(existing.map(cardInfo).map((c) => [c.slug, c]));

// Keep the existing home page order; newly Live pages go at the end.
const order = [...old.keys()];
const sorted = [...live].sort((a, b) => {
  const ia = order.indexOf(a.slug), ib = order.indexOf(b.slug);
  return (ia < 0 ? 1e6 : ia) - (ib < 0 ? 1e6 : ib);
});

function card(r) {
  const cta = old.get(r.slug)?.cta ?? `Read the case study<span class="sr-only">: ${esc(r.title)}</span> →`;
  return `  <article class="project-card">
    <span class="tag">${esc(r.area)}</span>
    <ul class="lens-tags" aria-label="Role focus">${r.lens.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    <h3 class="project-title">${esc(r.title)}</h3>
    <p class="project-desc">${esc(r.short)}</p>
    <a href="${r.slug}.html" class="project-cta">${cta}</a>
  </article>`;
}
const block = `${START}\n${sorted.map(card).join('\n\n')}${live.length < rows.length ? `\n\n${NOTE}` : ''}\n  ${END}`;

let newIndex;
if (indexHtml.includes(START.slice(0, 12))) {
  newIndex = indexHtml.replace(/<!-- cards:start[\s\S]*?<!-- cards:end -->/, () => block);
} else {
  // First run: replace the hand-written cards and the note.
  const re = /  <article class="project-card">[\s\S]*<\/article>(\n\n  <div class="coming-soon"[\s\S]*?<\/div>)?/;
  if (!re.test(indexHtml)) { console.error('Could not find the cards in index.html.'); process.exit(2); }
  newIndex = indexHtml.replace(re, () => block);
}

// ---- verification: every card must match Notion exactly ----
const problems = [];
function diff(label, notion, site) {
  if (notion === site) return;
  let i = 0; while (i < notion.length && notion[i] === site[i]) i++;
  problems.push(`${label}\n  Notion: …${notion.slice(Math.max(0, i - 25), i + 50)}\n  Site:   …${site.slice(Math.max(0, i - 25), i + 50)}`);
}
function verify(html, source) {
  const cards = [...html.matchAll(/<article class="project-card">[\s\S]*?<\/article>/g)].map((m) => cardInfo(m[0]));
  for (const r of live) {
    const c = cards.find((x) => x.slug === r.slug);
    if (!c) { problems.push(`${source}: no card for Live page "${r.slug}"`); continue; }
    diff(`${source}: ${r.slug} text differs from Notion Short description`, r.short, c.short);
    diff(`${source}: ${r.slug} heading differs from Notion Case study`, r.title, c.title);
    diff(`${source}: ${r.slug} label differs from Notion Area`, r.area, c.area);
    diff(`${source}: ${r.slug} tags differ from Notion Role lens`, r.lens.join(' | '), c.lens.join(' | '));
  }
  for (const c of cards) if (!liveBySlug.has(c.slug)) problems.push(`${source}: card for "${c.slug}" but its Notion Status is not Live`);
  const hasNote = html.includes('class="coming-soon"');
  if (hasNote !== live.length < rows.length) problems.push(`${source}: "More case studies" note should be ${live.length < rows.length ? 'shown' : 'removed'} (${live.length} of ${rows.length} Live)`);
}

if (flag('--check')) {
  verify(indexHtml, 'index.html (as committed)');
} else {
  // Report what the rebuild changes, then verify what would be written.
  for (const r of live) {
    const o = old.get(r.slug);
    if (o && o.short !== r.short) console.log(`Notice: card for ${r.slug} was out of step with Notion and will be rebuilt.`);
  }
  verify(newIndex, 'built index.html');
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
if (flag('--check')) { console.log(`OK: ${live.length} Live cards and Related work links match Notion.`); process.exit(0); }

// ---- sitemap ----
const urls = [`${SITE}/`, ...sorted.map((r) => `${SITE}/${r.slug}.html`)];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;

// ---- write ----
const changed = [];
const put = (f, content, before) => { if (content !== before) { writeFileSync(join(root, f), content); changed.push(f); } };
put('index.html', newIndex, indexHtml);
for (const [f, { html, next }] of pages) put(f, next, html);
let oldMap = ''; try { oldMap = read('sitemap.xml'); } catch {}
put('sitemap.xml', sitemap, oldMap);
console.log(changed.length ? `Updated: ${changed.join(', ')}` : 'Nothing to change.');
console.log(`${live.length} of ${rows.length} case studies Live; note ${live.length < rows.length ? 'kept' : 'removed'}.`);
