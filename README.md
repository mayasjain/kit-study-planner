# KIT Study Planner

A local-first React planner for KIT Informatik B.Sc., SPO 2022, with a movable handbook-style semester table.

## Getting started

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Plans are saved in the browser; use Settings to export JSON backups.

## Project structure

```text
src/
  main.jsx          Browser entry point
  App.jsx           Navigation and application actions
  pages/            Overview, plan, exams, catalogue, requirements, settings
  components/       Shared layout, study grid, module drawer and source details
  hooks/            Plan state, persistence and computed values
  domain/           Catalogue, planning, migrations and requirement rules
  lib/              Browser storage and backup helpers
  data/             Generated handbook catalogue
  styles/           Base, handbook details and roadmap styles
public/             Source handbook PDF
scripts/            Reproducible handbook import
tests/             Domain and rendering regression tests
```

## Hosting on Cloudflare

The app uses Cloudflare Workers static asset hosting, configured in `wrangler.jsonc`. There is no server-side Worker script: Cloudflare serves the production files from `dist/`.

For GitHub deployment, select `mayasjain/kit-study-planner` in Cloudflare and use:

| Setting           | Value                               |
| ----------------- | ----------------------------------- |
| Project name      | `kit-study-planner`                 |
| Production branch | `main`                              |
| Build command     | `npm run build`                     |
| Deploy command    | `npx wrangler deploy`               |
| Root directory    | Repository root (leave the default) |

For a local deployment:

```sh
npx wrangler login
npm run deploy
```

`deploy` checks formatting, runs tests, builds the app, and uploads the static assets. Only the public build is uploaded; browser-saved plans and local backups are not part of it.

A hosted website has separate browser storage from localhost. Export your current plan from Settings, then import it on the hosted site.

## Development

| Command           | Purpose                                 |
| ----------------- | --------------------------------------- |
| `npm run dev`     | Start the development server            |
| `npm test`        | Run domain and rendering tests          |
| `npm run build`   | Create the production build in `dist/`  |
| `npm run preview` | Preview the production build            |
| `npm run format`  | Format source, styles and documentation |
| `npm run check`   | Check formatting, run tests and build   |

Dependencies, generated builds and temporary extraction files are ignored by Git. The PDF and generated catalogue are intentional source assets. Rebuild the catalogue with Python and PyMuPDF:

```sh
python3 scripts/import_handbook.py /path/to/handbook.pdf
```

See [handbook sources and planning behavior](docs/handbook.md) for the source edition, elective choices, saved-plan migrations and validation limits.

This is an independent planner, not KIT Campus Management or an official KIT service.
