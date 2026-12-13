# Calendar UI prototype

A clickable, frontend-only prototype for checking UI and UX before development starts. The interface is in zh-TW. All data is invented, lives in memory and resets on reload.

## Run it

```sh
npm ci
npm run dev      # Vite prints the local address (port 5174)
```

| Command | What it does |
| --- | --- |
| `npm run build:static` | Type check and build into `static/`, which opens without a server (`npm run build` does the same) |
| `npm test` | Unit tests: dates, URL masking, cycle maths, privacy rules, source rules |

| Screen | Address |
| --- | --- |
| Login | `#/login` |
| Devices and sessions | `#/devices` |
| Calendar | `#/calendar/month`, `/week`, `/day`, plus an optional date such as `/2026-12-16` |
| iCal subscriptions | `#/subscriptions` |
| Expenses | `#/expenses` |
| Personal records (list of trackers) | `#/personal` (neutral on purpose) |
| One tracker | `#/personal/t1a2b` (mock tracker; archived example `#/personal/t7k9m`) |
| Settings | `#/settings` |

Good to know while clicking:

- "Today" is fixed at Sunday 2026-12-13, so the sample data always lines up.
- Any password works. The password `wrong` shows the login error. Never type a real one.
- Screens open without logging in, so each address can be checked directly.
- The third subscription is the failing one. It recovers when you replace its URL.
- Code changes need a manual page reload. Hot reload is off because it needs a websocket.

## Static build

`static/` is a copy of the prototype that needs no server. The same build is what GitHub Pages serves.

**Rebuild:** `npm run build:static`. Each build empties `static/` first, so do not keep anything else there.

**Open from disk:** double-click `static/index.html`. Keep the `assets` folder next to it.

Good to know when it runs from a `file://` address:

- Checked in Chrome only. In another browser, if the numerals look plain, the browser has blocked the font files. Everything else should still work.
- Screens can be opened directly by adding the address to the end, for example `index.html#/calendar/week`.
- The sample invite link points to a fake `calendar.example.com` address and opens nothing. It is only an example.
- Browsers block module scripts on `file://`, so this build uses one classic script. `scripts/postbuild.mjs` fixes the tags in `index.html` and stops the build if they are not what it expects. Running `vite build` alone skips that step and gives a blank page.

## Personal records as trackers

`#/personal` lists several trackers, each with its own name, icon and privacy settings, and an archived section. Only the cycle kind is offered. Several trackers of the same kind are allowed, each with its own entries, estimate and calendar mark (new ones start with the calendar mark and re-authentication off). Each tracker can be renamed, archived or deleted (deleting also deletes its entries, and the dialog says so). The data model and the shared-versus-separate tables discussion are in [docs/data-model.md](./docs/data-model.md).

## Design choices

- **Look:** modelled on the Taiwanese tear-off day calendar: white sheets on a green board, heavy numerals, red Sundays and green Saturdays. It is strongest on login and in day view, and quiet elsewhere.
- **Month:** full event chips on desktop. On mobile, dots plus a list for the selected day.
- **Week:** a time grid on desktop. On mobile, a list by day, because seven columns do not fit at 390 px.
- **Day:** the day sheet plus a timeline. Early and late hours appear only when something happens in them.
- **Imported events:** a lock on every event, the source calendar in the details, and no edit button. There is no "add event" because v1 has no local events.
- **Mobile navigation:** five tabs. Devices is inside Settings.
- **Strings:** all in `src/i18n/zh-TW.ts`. A test fails if Chinese text appears elsewhere, apart from sample data in `src/mock`.
- **Font:** numerals use Barlow Condensed, bundled locally. Everything else uses system fonts.

## Assumptions

**Expenses** (requirements undecided, this is a proposal)

- Expenses only: no income, budgets or recurring items.
- TWD only, whole numbers.
- Fields: amount, date, category and an optional note. No payment method or shop.
- Built-in categories, and the user can add more.
- The calendar shows how many expenses a day has. Showing amounts there is opt-in.

**Cycle tracking** (requirements undecided, this is a proposal)

- Only the start date is required. End date, level, signs and note are optional.
- One tap records "started today" or "ended today".
- The next start is a plain average of past intervals, plus or minus two days. It is labelled as an estimate and can be turned off. There is no fertility information.

**Elsewhere**

- Several subscriptions per user, and a manual "sync now" button.
- Weeks start on Sunday, and the calendar opens on month view.
- Exports leave out private iCal URLs.
- Invites have an optional note so an admin can tell them apart. The reference data model has no such field.
- The app name 「我的日曆」 is a placeholder.

## Privacy choices

- Calendar cells, agenda rows, tooltips, screen-reader labels, browser tab titles and toasts never name cycle data. They show only the tracker's own name and emoji.
- The user picks a neutral name (suggested as "personal record 1", unique among all trackers) and an emoji (a random neutral default, or any single emoji they type). The app asks to keep the name discreet because it can be seen on screen.
- The cycle screen can be hidden with one tap, or set to ask for the password or passkey on every visit (off by default).
- **Remaining risk:** a neutral icon on several days in a row each month can still suggest what it means. The calendar mark can be turned off.
- A private iCal URL is never stored in app state. Only the host is kept, and there is no "show URL" button.
- Sync errors never contain the URL.
- No network calls, browser storage or remote assets.

## Open UX questions

1. Expenses: is the field list right? Are income, recurring items or other currencies needed in v1?
2. Cycle: are these fields enough, and should the estimate be in v1?
3. Cycle: should the calendar mark be off by default, given the pattern risk above?
4. Cycle: should opening the screen require re-authentication by default?
5. Calendar: is month the right default view on mobile, or should it be week or day?
6. Calendar: should weeks start on Sunday, Monday, or be a setting?
7. Calendar: is a lock on every event useful, given that v1 events are all imported?
8. Subscriptions: keep "sync now", and allow several subscriptions?
9. Devices: the requirements ask for both "revoke all others" and a revoke-all that includes the current device. Both are here. Keep both?
10. Export: JSON, CSV with ICS, or both? Should iCal URLs ever be included?
11. Invites: is the note field worth adding to the data model?

Not designed here because the brief did not list them: adding and removing passkeys, changing the password, accepting an invite, email password reset, an audit log view and dark mode.
