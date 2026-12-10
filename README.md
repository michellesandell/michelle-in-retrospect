# Michelle - A Life in Retrospect

A celebration of Michelle's life through her own words, photographs, memories, and recordings.

**Visit the memorial: [michellesandell.com](https://michellesandell.com/).**

This repository contains the source of Michelle Sandell's memorial website. It is a continuing family history project, preserving her writing and sharing photographs and memories with care.

## Website

- [Home](https://michellesandell.com/)
- [Her Life](https://michellesandell.com/life-history/) - Michelle's own words and historical photographs.
- [Memories](https://michellesandell.com/life-stories/)
- [Favourites](https://michellesandell.com/favourites/)
- [Gallery](https://michellesandell.com/photo-gallery/)
- [Her Wishes](https://michellesandell.com/michelles-wishes/)

## Design and Technology

The site uses [Hugo](https://gohugo.io/) with a local Vintage Botanical theme, plain HTML, CSS, and small local JavaScript files. The design combines warm cream, olive green, botanical ornaments, serif headings, and comfortable reading typography.

Photographs with colourised alternatives share a single Gallery entry. The inline reveal and integrated photograph viewer provide version switching, zoom, download, and collection navigation. Full-size image links remain available without JavaScript. Colourised versions are interpretations, not replacements for the original photographs.

## Local Development

Use Hugo 0.170.1, the version pinned in the deployment workflow. No Node package installation is required to build the website.

```sh
hugo server
```

Open http://localhost:1313/ to preview the site.

Generate the production website with:

```sh
hugo --printPathWarnings
```

The generated output is in `public/`, which is excluded from version control.

## Repository Structure

| Path | Purpose |
| --- | --- |
| `content/` | Page content, including original writings |
| `data/gallery.json` | Shared photograph catalogue, captions, and image references |
| `static/media/` | Approved public WebP photographs and artwork |
| `themes/vintage-botanical/layouts/` | Shared page templates, photograph partials, and shortcode |
| `themes/vintage-botanical/static/` | Local styles and photograph interaction scripts |
| `static/CNAME` | Production custom domain |
| `tests/photo-viewer-smoke.mjs` | Browser layout and interaction checks |
| `.github/workflows/hugo-build.yml` | Build, validation, and GitHub Pages deployment |

## Testing and Deployment

GitHub Actions builds and validates the generated website on pushes to `main` and on manual workflow runs. The checks cover routes, local links, image references and approved media inventory, selected photograph checksums, icons, JavaScript syntax, responsive layouts, and viewer interactions. Deployment to GitHub Pages follows a successful build and validation on `main`, with a production domain check.

To run the browser smoke test locally after building, use Node.js and a Chrome or Chromium executable available on PATH as `google-chrome` or `chromium`:

```sh
node --check public/js/photo-reveal.js
node --check public/js/photo-viewer.js
node tests/photo-viewer-smoke.mjs
```

Manual browser and physical-device review complements automated checks.

## Historical Material

Preserve original wording and photographs. Distinguish confirmed facts from uncertain dates, locations, and colourised interpretations. Only approved public material belongs in this repository; private archival masters and records are maintained separately. Public availability does not imply permission to reuse family photographs or writings.

See [AGENTS.md](AGENTS.md) for maintenance and publication guidelines.
