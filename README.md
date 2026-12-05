# Sovereign County RP - Development Ledger

A static, responsive dashboard starter for GitHub Pages. It presents a public server-status note, development roadmap, daily field notes, and staff journal posts in the Sovereign County visual language.

## Preview

Open `index.html` in a browser. No build step is required. The roadmap status filter works on the static sample data.

## Content is sample data

The figures and entries in `app.js` are illustrative starting content. Confirm the real completion percentages and update every sample announcement, report, and post before publishing. The "soft launch" copy reflects the December 4, 2026 launch context.

## Publish on GitHub Pages

1. Add the files in this folder to the repository root.
2. In the repository, open **Settings  Pages** and set the source to **GitHub Actions**.
3. Push to `main`. The included `.github/workflows/pages.yml` workflow builds and deploys the static site.
4. GitHub Pages will publish the site at the repository's Pages URL after the workflow succeeds.

## Staff publishing and Supabase

This first pass is a public, static front end. It does not contain a login form or persist staff edits. GitHub Pages cannot safely host passwords, service-role keys, or a private admin API. The planned Supabase layer should provide Auth, role assignments, row-level security, and the data tables behind announcements, roadmap items, daily reports, and journal posts. Only a Supabase anon/publishable key belongs in browser code, and only after the database policies are configured and reviewed.

Recommended next implementation step: replace the arrays in `app.js` with Supabase reads, add an authenticated `/admin` view for authorized staff, and protect every write with database row-level security. Keep owner-only permission changes separate from routine editor access. Do not put a shared admin password or Supabase service-role key in this repository.

## Where to edit the current sample

- `app.js`: roadmap items, public reports, journal cards, and their sample content.
-  `assets/`: generated bayou hero, county seal, wayfinder, and ledger emblems.
- `index.html`: page structure and visible copy.
- `styles.css`: layout, colors, typography, and responsive behavior.

## Design notes

- Colors: charcoal, warm parchment, oxblood, brass, and muted field green.
- Typography: editorial serif headings with compact sans-serif and mono labels.
- No external JavaScript frameworks or build pipeline; the layout is GitHub Pages friendly.

