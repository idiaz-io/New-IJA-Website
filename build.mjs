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
  <meta name="theme-color" content="#FBF6EA">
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
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&family=El+Messiri:wght@500;600;700&family=Source+Sans+3:wght@400;600;700&display=swap">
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

  <div class="tileband" aria-hidden="true"></div>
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


/* ---------- Artwork: tilework and the portal ----------
   The site's identity is drawn here, not downloaded. The tile is the classic
   star-and-cross pattern of Persian shrine tilework; the portal is an iwan,
   a tiled frame with a pointed arch. js/main.js colours the sky inside the
   hero portal to match the time of day in Miami.                            */
const TILES = {
  rich:  { cross: '#0B4A3C', a: '#1F8C80', b: '#D9A441', inner: '#FBF6EA', grout: '#F6ECD3', crossdot: '#F6ECD3' },
  light: { cross: '#F3E6C4', a: '#0B4A3C', b: '#1F8C80', inner: '#D9A441', grout: '#FBF6EA', crossdot: '#D9A441' },
};
function starPts(cx, cy, R) {
  const r = R * 0.7654, pts = [];
  for (let k = 0; k < 16; k++) {
    const a = ((k * 22.5 - 90) * Math.PI) / 180, rad = k % 2 ? r : R;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}
function tileShapes(s, c) {
  const R = s / 2;
  let o = `<rect width="${2 * s}" height="${2 * s}" fill="${c.cross}"/>`;
  [[R, R, c.a], [3 * R, R, c.b], [R, 3 * R, c.b], [3 * R, 3 * R, c.a]].forEach(([x, y, f]) => {
    o += `<polygon points="${starPts(x, y, R)}" fill="${f}" stroke="${c.grout}" stroke-width="2"/><polygon points="${starPts(x, y, R * 0.42)}" fill="${c.inner}"/>`;
  });
  [[0, 0], [2 * R, 0], [0, 2 * R], [2 * R, 2 * R], [4 * R, 0], [0, 4 * R], [4 * R, 2 * R], [2 * R, 4 * R], [4 * R, 4 * R]].forEach(([x, y]) => {
    o += `<rect x="${x - R * 0.14}" y="${y - R * 0.14}" width="${R * 0.28}" height="${R * 0.28}" transform="rotate(45 ${x} ${y})" fill="${c.crossdot}"/>`;
  });
  return o;
}
const tilePattern = (id, s, c) => `<pattern id="${id}" width="${2 * s}" height="${2 * s}" patternUnits="userSpaceOnUse">${tileShapes(s, c)}</pattern>`;
const tileFile = (s, c) => `<svg xmlns="http://www.w3.org/2000/svg" width="${2 * s}" height="${2 * s}" viewBox="0 0 ${2 * s} ${2 * s}">${tileShapes(s, c)}</svg>\n`;

const ARCH = 'M70,580 L70,270 C70,185 135,135 220,62 C305,135 370,185 370,270 L370,580 Z';
function portalFrame(uid, inner, label) {
  return `<svg class="portal" viewBox="0 0 440 580" role="img" aria-label="${esc(label)}" data-portal-label>
  <defs>
    ${tilePattern(uid + '-tile', 40, TILES.rich)}
    <clipPath id="${uid}-clip"><path d="${ARCH}"/></clipPath>${inner.defs || ''}
  </defs>
  <rect width="440" height="580" rx="6" fill="#072E26"/>
  <rect x="12" y="12" width="416" height="568" fill="url(#${uid}-tile)"/>
  <rect x="12" y="12" width="416" height="568" fill="none" stroke="#D9A441" stroke-width="2"/>
  <path d="${ARCH}" fill="none" stroke="#072E26" stroke-width="30"/>
  <path d="${ARCH}" fill="none" stroke="#F6ECD3" stroke-width="20"/>
  <path d="${ARCH}" fill="none" stroke="#D9A441" stroke-width="2.5"/>
  <g clip-path="url(#${uid}-clip)">${inner.body}</g>
</svg>`;
}
/* The hero portal. Shown as a daytime sky until the script sets the real one. */
function portalSky(uid) {
  return portalFrame(uid, {
    defs: `
    <linearGradient id="${uid}-sky" x1="0" y1="0" x2="0" y2="1"><stop data-sky offset="0" stop-color="#8FD0CC"/><stop data-sky offset=".62" stop-color="#F7E9C4"/><stop data-sky offset="1" stop-color="#F7E9C4"/></linearGradient>
    <radialGradient id="${uid}-glow"><stop offset="0" stop-color="#FFF3C4" stop-opacity=".85"/><stop offset="1" stop-color="#FFF3C4" stop-opacity="0"/></radialGradient>
    <mask id="${uid}-crescent"><circle r="15" fill="#fff"/><circle cx="7" cy="-5" r="13" fill="#000"/></mask>`,
    body: `
    <rect x="60" y="50" width="320" height="540" fill="url(#${uid}-sky)"/>
    <g data-stars fill="#FDF6DC" opacity="0"><circle cx="150" cy="210" r="1.6"/><circle cx="262" cy="165" r="1.9"/><circle cx="205" cy="128" r="1.4"/><circle cx="118" cy="290" r="1.5"/><circle cx="318" cy="262" r="1.7"/><circle cx="238" cy="232" r="1.2"/><circle cx="178" cy="300" r="1.3"/><circle cx="296" cy="330" r="1.4"/><circle cx="135" cy="352" r="1.2"/><circle cx="342" cy="372" r="1.3"/><circle cx="222" cy="92" r="1.2"/><circle cx="270" cy="295" r="1.1"/><circle cx="96" cy="388" r="1.2"/></g>
    <path data-arc d="M92,430 A128 210 0 0 1 348,430" fill="none" stroke="#0B4A3C" stroke-opacity=".4" stroke-width="1.5" stroke-dasharray="2 7" stroke-linecap="round"/>
    <g data-orb transform="translate(220,220)">
      <circle data-glow r="42" fill="url(#${uid}-glow)"/>
      <circle data-sun r="15" fill="#E9A92B"/>
      <circle data-moon r="15" fill="#FDF6DC" mask="url(#${uid}-crescent)" opacity="0"/>
    </g>
    <g data-land fill="#0B4A3C">
      <rect x="60" y="430" width="320" height="160"/><rect x="146" y="398" width="148" height="34"/><rect x="176" y="380" width="88" height="20"/>
      <path d="M178,382 C150,350 172,316 220,292 C268,316 290,350 262,382 Z"/><rect x="218.500" y="270" width="3" height="26"/><circle cx="220" cy="268" r="4"/>
      <g id="${uid}-minaret"><rect x="102" y="306" width="16" height="126"/><rect x="97" y="322" width="26" height="7"/><rect x="99" y="372" width="22" height="5"/><path d="M102,308 C100,292 110,286 110,274 C110,286 120,292 118,308 Z"/><rect x="109" y="262" width="2" height="14"/></g>
      <use href="#${uid}-minaret" transform="translate(220,0)"/>
      <path d="M146,400 q12,-16 24,0 Z"/><path d="M270,400 q12,-16 24,0 Z"/>
    </g>
    <text x="220" y="474" text-anchor="middle" font-family="'Source Sans 3',system-ui,sans-serif" font-size="16" fill="#CFE3DA">Next prayer</text>
    <text data-portal-next x="220" y="515" text-anchor="middle" font-family="'El Messiri',Georgia,serif" font-weight="700" font-size="37" fill="#FBF6EA">Prayer times</text>
    <text data-portal-in x="220" y="545" text-anchor="middle" font-family="'Source Sans 3',system-ui,sans-serif" font-weight="600" font-size="16" fill="#E9C46A"></text>`,
  }, 'The sky over IJA Miami, with the next prayer time');
}
/* The same portal framing a photograph */
function portalPhoto(uid, src, alt) {
  return portalFrame(uid, { body: `<image href="${src}" x="60" y="50" width="320" height="540" preserveAspectRatio="xMidYMid slice"/>` }, alt);
}
function writeArt() {
  writeFileSync(join(ROOT, 'assets/tile-rich.svg'), tileFile(40, TILES.rich));
  writeFileSync(join(ROOT, 'assets/tile-light.svg'), tileFile(40, TILES.light));
  /* One tile star, used as a small section mark and list bullet */
  writeFileSync(join(ROOT, 'assets/star-mark.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><polygon points="${starPts(24, 24, 23)}" fill="#1F8C80"/><polygon points="${starPts(24, 24, 10)}" fill="#D9A441"/></svg>\n`);
  /* A tiled arch used as the motif on inner page headers */
  writeFileSync(join(ROOT, 'assets/arch-tile.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="400" viewBox="50 40 340 425"><defs>${tilePattern('t', 40, TILES.rich)}</defs>` +
    `<path d="${ARCH}" fill="url(#t)"/><path d="${ARCH}" fill="none" stroke="#072E26" stroke-width="30"/><path d="${ARCH}" fill="none" stroke="#F6ECD3" stroke-width="20"/><path d="${ARCH}" fill="none" stroke="#D9A441" stroke-width="2.5"/></svg>\n`);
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
let photoCount = 0;
writeArt();
const written = [];

for (const { meta, body, src } of pages) {
  const out = meta.out;
  const root = meta.root || (out.includes('/') ? '../' : './');
  const html = (head(meta, root, out) + header(meta, root) + '\n' + body.trimEnd() + '\n' + footer(meta, root))
    .replace('{{portal}}', () => portalSky('hero'))
    .replace(/\{\{archphoto:([^|}]+)\|([^}]+)\}\}/g, (_, src, alt) => portalPhoto('ph' + (photoCount++), root + src, alt))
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
