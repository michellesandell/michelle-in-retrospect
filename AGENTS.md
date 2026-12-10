# Memorial Website Maintenance

This is a personal memorial and family history website. Keep changes simple, respectful, and consistent with its existing design.

## Content and Preservation

- Preserve Michelle's original writing verbatim unless an explicitly approved correction is required. Mark editorial additions separately.
- Use authentic source material. Do not invent memories, quotations, dates, relationships, or biographical details. Qualify uncertain historical information.
- Obtain approval before publishing new family photographs, writings, or personal information.
- Keep private archival masters, correspondence, estate records, and project records outside this public repository.
- Use Australian English, Oxford commas, ordinary hyphens, Title Case headings, and ordinal dates in new editorial text. Do not retroactively restyle original writing.

## Website Maintenance

- Retain existing routes, the Vintage Botanical design, responsive reading layout, and lightweight Hugo architecture.
- Use `data/gallery.json` as the shared photograph catalogue. Reuse existing public image files and the photograph partial and shortcode rather than duplicating assets.
- For paired originals and colourised images, retain both variants and provide accurate captions, alternative text, and dimensions. Keep the colourised interpretation distinguishable from the original.
- Preserve the inline reveal, native dialog viewer, keyboard controls, focus and scroll restoration, and direct image fallback. Downloads must point only to approved public website files.
- When adding approved media, update the explicit media and viewer inventories in the build workflow and adjust relevant tests intentionally. Do not bypass validation to make a change pass.
- Avoid unnecessary dependencies, external services, and tracking.

## Validation and Publishing

- Use the Hugo version pinned in the GitHub Actions workflow.
- Build with `hugo --printPathWarnings`, validate generated files, and run the existing browser smoke tests. Review desktop and mobile presentation.
- Use only the authorised repository owner account for changes. Verify the authenticated account, repository permissions, and commit attribution before publishing.
- Keep Git history intact. Do not force-push, change DNS, alter deployment settings, or publish private material as part of ordinary maintenance.
- Confirm successful GitHub Pages deployment after approved changes to `main`. Record unresolved visual or accessibility checks accurately.
