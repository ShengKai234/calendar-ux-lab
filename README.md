# Calendar UI prototypes

Two clickable, mock-data UI prototypes of a self-hostable personal calendar, made for UI/UX review and discussion.

**This is not the product.** There is no backend, no real login and no real personal data. Everything is invented, lives in memory and resets on reload. The interface text is in Traditional Chinese (zh-TW).

## The two prototypes

| | [`claude/`](./claude/) | [`agy/`](./agy/) |
| --- | --- | --- |
| Look | Tear-off paper calendar: green board, heavy numerals (bundled Barlow Condensed) | Clean SaaS look, teal, system fonts |
| Start | Opens at the login screen | Opens already logged in, on the calendar |
| Cycle tracking | Neutral route, discreet name and icon, a "what others may see" preview | Discreet label mode plus a blur curtain, optional re-authentication |
| Expenses | Hide-amounts toggle, quick add | Category filter, add, edit and delete |
| Mobile navigation | 5 tabs, devices inside Settings | 4 tabs plus a "More" sheet |
| Device revoke | Confirmation dialog | Immediate, with a toast |

Both are React + Vite + TypeScript, make no network requests and bundle their fonts. Each folder has its own README with design choices, assumptions and open questions.

## Try them online

Live builds on GitHub Pages (published by the workflow below): open `/claude/` and `/agy/` under this repository's Pages site, or start from the Pages root.

## Run locally

```sh
cd claude && npm ci && npm run dev
cd agy && npm ci && npm run dev
```

`npm test` runs the unit tests and `npm run build:static` makes the static build in each folder.

## How Pages is built

`.github/workflows/pages.yml` runs on every push to `main` (and manually). For each prototype it runs `npm ci`, `npm test` and `npm run build:static`, which produces a relative-path, hash-routed build. The workflow then assembles `claude/`, `agy/` and a small landing page (`site/index.html`) into one site and deploys it with the official Pages actions.

## Discussion

Open questions are tracked as [Issues](../../issues), one per question. Please comment there.
