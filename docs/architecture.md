# Architecture

## Overview

Static site built with HTML, CSS, and vanilla JavaScript. Hosted on GitHub Pages.

## Tech Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Markup | HTML5 | Page structure |
| Styling | CSS3 | Visual design |
| Scripting | Vanilla JS | Interactive features |
| Prayer Times | PrayTimes.js | Jafari prayer time calculations |
| Hosting | GitHub Pages | Static file serving with HTTPS |
| CI/CD | GitHub Actions | Validation and deployment |

## Prayer Times System

Uses [PrayTimes.js](http://praytimes.org/) with the Jafari (Ithna Ashari) calculation method.
Location configured for Hialeah Gardens, FL. Times calculated client-side in the browser.

## Deployment Flow

```
Push to main -> GitHub Actions -> HTML validation -> Link check -> Deploy to GitHub Pages -> Live at ijamiami.org
```

## Design Principles

- Accessibility first (semantic HTML, alt text, heading hierarchy)
- Mobile responsive
- Fast loading (no build step, minimal dependencies)
- Content-driven (easy for non-technical members to request updates)
