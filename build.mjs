#!/usr/bin/env node
/* ==========================================================================
   IJA Miami — static site build (no dependencies)

   Every page shares one header, navigation and footer. Edit page content in
   src/pages/ or src/ijec/, edit the shared layout below, then run:

       node build.mjs

   The script writes finished HTML to the repo root (index.html, pages/, ijec/)
   so the site can be hosted as plain static files. It also checks that every
   internal link and asset reference points at a file that exists.
   ========================================================================== */

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SITE_URL = 'https://www.ijamiami.org/';
const ORG = 'Islamic Jaffaria Association of Miami, Inc.';
const ADDRESS = '10554 NW 132nd St, Hialeah Gardens, FL 33018';
const MAPS = 'https://www.google.com/maps/search/?api=1&query=10554+NW+132nd+St,+Hialeah+Gardens,+FL+33018';
const LIVE = 'https://www.youtube.com/@IJAMiami/streams';

/* ---------- Navigation: one source for header, mobile menu and footer ---------- */
const NAV = [
  { id: 'visit', label: 'Visit', items: [
    { href: 'pages/visit.html', label: 'Plan your visit', note: 'Where to go, when to arrive, who to ask' },
    { href: 'pages/prayer-timings.html', label: 'Prayer times', note: 'Today and the full month' },
    { href: 'pages/contact.html', label: 'Directions & contact', note: 'Map, phone and email' },
  ]},
  { id: 'whats-on', label: 'What’s On', items: [
    { href: 'pages/events.html', label: 'Events & calendar', note: 'Programs, majalis and Hijri dates' },
    { href: LIVE, label: 'Watch live', note: 'IJA Miami on YouTube', external: true },
    { href: 'pages/get-involved.html', label: 'Get involved', note: 'Sponsor a program or volunteer' },
  ]},
  { id: 'learn', label: 'Learn', items: [
    { href: 'pages/resident-alim.html', label: 'Resident Aalim', note: 'Maulana Jaffer Banglori' },
    { href: 'pages/duas.html', label: 'Duas & Ziyarat', note: 'Weekly supplications and texts' },
    { href: 'pages/resources.html', label: 'Qur’an & resources', note: 'Qur’an, Hadith and study tools' },
    { href: 'pages/scholars.html', label: 'Maraji’ & scholars', note: 'Sources of emulation' },
  ]},
  { id: 'support', label: 'Get Support', items: [
    { href: 'pages/support.html', label: 'Find the right help', note: 'Guidance, funerals and general questions' },
    { href: 'pages/resident-alim.html#ask', label: 'Ask the Aalim', note: 'Confidential religious guidance' },
    { href: 'pages/cemetery.html', label: 'Funeral & burial', note: 'Urgent help, any hour' },
    { href: 'pages/contact.html', label: 'Contact us', note: 'General inquiries' },
  ]},
  { id: 'community', label: 'Our Community', items: [
    { href: 'pages/our-community.html', label: 'About IJA', note: 'Who we are and what we value' },
    { href: 'pages/governing-body.html', label: 'Governing body', note: 'The elected board' },
    { href: 'ijec/index.html', label: 'IJEC Sunday School', note: 'Our school for children and youth' },
    { href: 'pages/give.html', label: 'Give & membership', note: 'Dues, monthly support and gifts' },
  ]},
];

const IJEC_NAV = [
  { href: 'ijec/index.html', label: 'Overview' },
  { href: 'ijec/enrollment.html', label: 'Enrollment' },
  { href: 'ijec/staff.html', label: 'Staff & contact' },
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isExternal = (href) => /^(https?:|mailto:|tel:)/.test(href);
const link = (root, href) => (isExternal(href) ? href : root + href);
const ext = (item) => (item.external ? ' target="_blank" rel="noopener"' : '');
const extMark = (item) => (item.external ? ' <span class="ext" aria-hidden="true">↗</span><span class="sr-only"> (opens YouTube in a new tab)</span>' : '');

const ICON = {
  pin: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.500C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/></svg>',
  phone: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  play: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M10.500 9.500v5l4-2.500z"/></svg>',
  moon: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.500A8 8 0 0 1 9.500 4 8 8 0 1 0 20 14.500z"/></svg>',
  chev: '<svg class="i i--chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
};

function head(meta, root, outPath) {
  const canonical = SITE_URL + (outPath === 'index.html' ? '' : outPath.replace(/index\.html$/, ''));
  const title = meta.home ? `IJA Miami — ${ORG}` : `${meta.title} | IJA Miami`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(meta.description)}">
  <link rel="canonical" href="${canonical}">
  <meta name="theme-color" content="#F4EEE1">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="IJA Miami">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(meta.description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${SITE_URL}assets/og-card.png">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="${root}assets/favicon.png">
  <link rel="apple-touch-icon" href="${root}assets/apple-touch-icon.png">
  <link rel="manifest" href="${root}site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Fraunces:opsz,wght,SOFT@9..144,400..700,50&family=Source+Sans+3:wght@400;600;700&display=swap">
  <script>try{if(localStorage.getItem('ija-theme')==='dark')document.documentElement.setAttribute('data-theme','dark')}catch(e){}</script>
  <link rel="stylesheet" href="${root}css/style.css">
</head>`;
}

function header(meta, root) {
  const groups = NAV.map((g) => {
    const current = meta.section === g.id;
    const items = g.items.map((it) =>
      `<li><a href="${link(root, it.href)}"${ext(it)}><span class="menu__label">${esc(it.label)}${extMark(it)}</span><span class="menu__note">${esc(it.note)}</span></a></li>`).join('');
    return `
        <div class="nav__group">
          <button type="button" class="nav__btn${current ? ' is-current' : ''}" aria-expanded="false" aria-controls="menu-${g.id}">${esc(g.label)}${ICON.chev}</button>
          <ul class="menu" id="menu-${g.id}" hidden>${items}</ul>
        </div>`;
  }).join('');

  const drawer = NAV.map((g) => `
        <details${meta.section === g.id ? ' open' : ''}>
          <summary>${esc(g.label)}${ICON.chev}</summary>
          <ul>${g.items.map((it) => `<li><a href="${link(root, it.href)}"${ext(it)}>${esc(it.label)}${extMark(it)}</a></li>`).join('')}</ul>
        </details>`).join('');

  const ijecBar = meta.site === 'ijec' ? `
  <div class="subsite">
    <div class="wrap subsite__in">
      <a class="subsite__brand" href="${root}ijec/index.html"><span class="subsite__mark" aria-hidden="true">IJEC</span><span><strong>Islamic Jaffaria Education Center</strong><small>The Sunday school of IJA Miami</small></span></a>
      <nav class="subsite__nav" aria-label="IJEC">
        ${IJEC_NAV.map((it) => `<a href="${root}${it.href}"${meta.out === it.href ? ' aria-current="page"' : ''}>${esc(it.label)}</a>`).join('\n        ')}
      </nav>
    </div>
  </div>` : '';

  return `
<body${meta.site === 'ijec' ? ' class="site-ijec"' : ''}>
  <a class="skip" href="#main">Skip to main content</a>

  <div class="util">
    <div class="wrap util__in">
      <a href="${MAPS}" target="_blank" rel="noopener">${ICON.pin}<span>${ADDRESS}</span><span class="sr-only"> (opens Google Maps in a new tab)</span></a>
      <div class="util__right">
        <a href="tel:+13055576835">${ICON.phone}<span>(305) 557-6835</span></a>
        <a href="${LIVE}" target="_blank" rel="noopener">${ICON.play}<span>Watch live</span><span class="sr-only"> (opens YouTube in a new tab)</span></a>
      </div>
    </div>
  </div>

  <header class="head">
    <div class="wrap head__in">
      <a class="brand" href="${root}index.html">
        <img class="brand__logo brand__logo--light" src="${root}assets/logo.png" alt="" width="151" height="240">
        <img class="brand__logo brand__logo--dark" src="${root}assets/logo-dark.png" alt="" width="151" height="240">
        <span class="brand__text"><strong>IJA Miami</strong><small>Islamic Jaffaria Association of Miami, Inc.</small></span>
      </a>
      <nav class="nav" aria-label="Main">${groups}
      </nav>
      <div class="head__tools">
        <a class="nextpill" href="${root}pages/prayer-timings.html"><span class="nextpill__k">Prayer times</span><span class="nextpill__v" data-next-prayer-short></span></a>
        <a class="btn btn--gold btn--sm" href="${root}pages/give.html">Give</a>
        <button type="button" class="iconbtn" data-theme-toggle aria-pressed="false" aria-label="Dark theme">${ICON.moon}</button>
        <button type="button" class="burger" aria-expanded="false" aria-controls="drawer"><span class="burger__bars" aria-hidden="true"></span><span>Menu</span></button>
      </div>
    </div>
    <nav class="drawer" id="drawer" aria-label="Main, mobile" hidden>
      <div class="wrap">
        <a class="drawer__top" href="${root}index.html">Home</a>${drawer}
        <div class="drawer__actions">
          <a class="btn btn--primary" href="${root}pages/prayer-timings.html">Prayer times</a>
          <a class="btn btn--gold" href="${root}pages/give.html">Give</a>
        </div>
      </div>
    </nav>
  </header>
  <a class="nextbar" href="${root}pages/prayer-timings.html"><span>Next prayer</span><strong data-next-prayer-short></strong><u>All times</u></a>${ijecBar}

  <main id="main">`;
}

function footer(meta, root) {
  const cols = NAV.map((g) => `
        <div>
          <h2 class="foot__h">${esc(g.label)}</h2>
          <ul>${g.items.map((it) => `<li><a href="${link(root, it.href)}"${ext(it)}>${esc(it.label)}${extMark(it)}</a></li>`).join('')}</ul>
        </div>`).join('');
  return `
  </main>

  <div class="frieze" aria-hidden="true"></div>
  <footer class="foot">
    <div class="wrap">
      <div class="foot__urgent">
        <p><strong>Urgent funeral or burial help, any hour:</strong> President Syed Jamil H. Rizvi <a href="tel:+13056071768">(305) 607-1768</a> · Br. Mohammed Iqbal <a href="tel:+17865542694">(786) 554-2694</a></p>
      </div>
      <div class="foot__grid">
        <div class="foot__about">
          <p class="foot__name">${ORG}</p>
          <p>A Shia Ithna-Ashari community serving South Florida since 1991.</p>
          <p><a href="${MAPS}" target="_blank" rel="noopener">${ADDRESS}</a><br><a href="tel:+13055576835">(305) 557-6835</a> · <a href="mailto:events@ijamiami.org">events@ijamiami.org</a></p>
          <p><a href="https://www.youtube.com/@IJAMiami" target="_blank" rel="noopener">YouTube</a> · <a href="https://www.instagram.com/ijamiami/" target="_blank" rel="noopener">Instagram</a></p>
        </div>${cols}
      </div>
      <div class="foot__base">
        <p>&copy; <span data-year>2026</span> ${ORG} · A registered 501(c)(3) non-profit</p>
        <p lang="ar" dir="rtl" class="foot__ar">لبيك يا حسين</p>
      </div>
    </div>
  </footer>

  <dialog class="dialog" id="site-dialog" aria-labelledby="site-dialog-title">
    <div class="dialog__in">
      <div class="dialog__head">
        <h2 id="site-dialog-title" tabindex="-1"></h2>
        <button type="button" class="iconbtn" data-dialog-close aria-label="Close">✕</button>
      </div>
      <div class="dialog__body" id="site-dialog-body"></div>
    </div>
  </dialog>

  <script src="${root}js/site-config.js"></script>
  <script src="${root}js/PrayTimes.js"></script>
  <script src="${root}js/events-data.js"></script>
  <script src="${root}js/main.js"></script>
</body>
</html>
`;
}

/* ---------- Build ---------- */
function loadPages(dir) {
  const full = join(ROOT, 'src', dir);
  return readdirSync(full).filter((f) => f.endsWith('.html')).map((f) => {
    const raw = readFileSync(join(full, f), 'utf8');
    const m = raw.match(/^<!--meta\s*([\s\S]*?)-->\s*/);
    if (!m) throw new Error(`src/${dir}/${f} is missing its <!--meta {...}--> header`);
    return { meta: JSON.parse(m[1]), body: raw.slice(m[0].length), src: `src/${dir}/${f}` };
  });
}

const pages = [...loadPages('pages'), ...loadPages('ijec')];
const written = [];

for (const { meta, body, src } of pages) {
  const out = meta.out;
  const root = meta.root || (out.includes('/') ? '../' : './');
  const html = (head(meta, root, out) + header(meta, root) + '\n' + body.trimEnd() + '\n' + footer(meta, root))
    .replaceAll('{{root}}', root)
    .replaceAll('{{maps}}', MAPS)
    .replaceAll('{{live}}', LIVE);
  mkdirSync(dirname(join(ROOT, out)), { recursive: true });
  writeFileSync(join(ROOT, out), `<!-- Generated by build.mjs from ${src}. Edit the source, not this file. -->\n` + html);
  written.push({ out, html });
}

/* sitemap.xml */
const urls = written.filter((p) => !/404|pages\/ijec\.html/.test(p.out))
  .map((p) => SITE_URL + (p.out === 'index.html' ? '' : p.out.replace(/index\.html$/, '')));
writeFileSync(join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);

/* ---------- Check internal links, anchors and assets ---------- */
let problems = 0;
const idsOf = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const byOut = new Map(written.map((p) => [p.out, p]));
for (const { out, html } of written) {
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const ref = m[1];
    if (isExternal(ref) || ref.startsWith('data:') || ref.startsWith('//')) continue;
    const [path, hash] = ref.split('#');
    const target = path ? posix.normalize(posix.join(posix.dirname(out), path)) : out;
    if (!existsSync(join(ROOT, target))) { console.error(`BROKEN  ${out} -> ${ref}`); problems++; continue; }
    if (hash && byOut.has(target) && !idsOf(byOut.get(target).html).has(hash)) { console.error(`NO ANCHOR  ${out} -> ${ref}`); problems++; }
  }
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) { console.error(`H1 COUNT  ${out}`); problems++; }
}
console.log(`Built ${written.length} pages. ${problems ? problems + ' problem(s) found.' : 'All internal links and anchors resolve.'}`);
process.exit(problems ? 1 : 0);
