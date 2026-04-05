# Deployment Guide

## Overview

Deployed automatically via GitHub Pages on every push to `main`.

## How It Works

1. Push to `main` (directly or via merged PR)
2. GitHub Actions runs validation
3. Site deploys to GitHub Pages
4. Live at [www.ijamiami.org](https://www.ijamiami.org) within minutes

## Custom Domain

In **Settings > Pages**:
- Custom domain: `www.ijamiami.org`
- HTTPS: Enforced

DNS records:
- CNAME: `www` -> `idiaz-io.github.io`
- A records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`

## Rollback

```bash
git log --oneline
git revert <commit-hash>
git push origin main
```
