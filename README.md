# IJA Miami — Islamic Jafaria Association of Miami

[![Website](https://img.shields.io/website?url=https%3A%2F%2Fwww.ijamiami.org&label=ijamiami.org)](https://www.ijamiami.org)
[![GitHub issues](https://img.shields.io/github/issues/idiaz-io/New-IJA-Website)](https://github.com/idiaz-io/New-IJA-Website/issues)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

#### [Website](https://www.ijamiami.org) · [Report a Bug](https://github.com/idiaz-io/New-IJA-Website/issues/new?template=bug-report.md) · [Request a Feature](https://github.com/idiaz-io/New-IJA-Website/issues/new?template=feature-request.md) · [Contributing](CONTRIBUTING.md)

The official community website for the **Islamic Jafaria Association of Miami**, serving the Shia Muslim community in South Florida.

---

## Features

- **Prayer Timings** — Accurate daily prayer times using the Jafari calculation method (PrayTimes.js)
- **Events** — Community events, programs, and announcements
- **Duas & Resources** — Collection of duas and Islamic educational resources
- **Scholars** — Information about community scholars
- **Cemetery** — Cemetery information and services
- **IJEC** — Islamic Jafaria Education Center information
- **Governing Body** — Community leadership and governance
- **Contact** — Direct contact with the IJA Miami team

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Markup | HTML5 |
| Styling | CSS3 |
| Scripting | Vanilla JavaScript |
| Prayer Times | [PrayTimes.js](http://praytimes.org/) (Jafari method) |
| Hosting | GitHub Pages |

## Project Structure

```
├── index.html
├── pages/
│   ├── prayer-timings.html
│   ├── events.html
│   ├── cemetery.html
│   ├── duas.html
│   ├── scholars.html
│   ├── governing-body.html
│   ├── ijec.html
│   ├── resources.html
│   └── contact.html
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   └── PrayTimes.js
├── assets/
│   └── logo.jpg
└── docs/
```

## Getting Started

```bash
git clone https://github.com/idiaz-io/New-IJA-Website.git
cd New-IJA-Website
python3 -m http.server 8000
```

Visit `http://localhost:8000` in your browser.

## Contributing

We welcome contributions. Please read our [Contributing Guide](CONTRIBUTING.md) before submitting changes.

## Community

**Islamic Jafaria Association of Miami**
10554 NW 132nd St, Hialeah Gardens, FL 33018
[www.ijamiami.org](https://www.ijamiami.org)

## License

MIT License — see [LICENSE](LICENSE) for details.

## Editing the site (community-hub branch)

Every page shares one header, menu and footer, so pages are assembled by a small build script with no dependencies.

- Page content lives in `src/pages/` and `src/ijec/`. Edit those, not the generated `index.html`, `pages/` or `ijec/` files.
- The shared header, navigation and footer are in `build.mjs`.
- Run `node build.mjs` after any change. It rebuilds every page and the sitemap, and fails if an internal link, anchor or asset is broken.
- Events and the weekly schedule: `js/events-data.js`. Past events archive themselves by Miami date.
- Settings people will change (Hijri date adjustment, fundraising total, Resident Aalim's phone and mailbox, Stripe links): `js/site-config.js`.
- IJEC is its own sub-site under `ijec/`.
