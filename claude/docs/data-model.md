# Personal records: data model proposal

The prototype keeps several personal-record **trackers** per user. Today only the `cycle` kind can be created. `medication` and `fitness` are declared as placeholders so the model is ready for them, but nothing can create them yet. See `src/lib/trackers.ts` for the typed version and `tests/trackers.test.ts` for the rules.

## Common shape

Every kind has the same outer shape: a named thing the user owns, with privacy settings, holding dated entries.

### `trackers`

| column | notes |
| --- | --- |
| `id` | opaque, random-looking (for example `t1a2b`); appears in the address bar, so it never contains the kind |
| `user_id` | owner |
| `kind` | `cycle`, `medication`, `fitness` (enabled kinds are an app-level list) |
| `name` | the user's own name; shown only on the tracker's own page, and only when discreet mode is off |
| `icon` | small fixed set |
| `discreet_label` | null: discreet mode off; text: shown to others; blank text: neutral default name |
| `show_on_calendar` | draw a neutral mark on the calendar |
| `reauth_on_open` | ask for password or passkey every time the tracker is opened |
| `archived` | hidden from the active list and from the calendar; entries are kept |
| `options` | kind-specific switches (cycle: show the next-start estimate) |

### `tracker_entries`

| column | notes |
| --- | --- |
| `id` | opaque |
| `tracker_id` | foreign key, `ON DELETE CASCADE` |
| `start`, `end` | dates; `end` is optional (still ongoing) |
| `note` | optional, short |
| `payload` | kind-specific fields as JSON, validated per kind |

In the prototype the payload is a TypeScript union discriminated by `kind`, and an entry can only be built when `payload.kind === tracker.kind`.

Cycle payload: `{ level?: 'light' | 'medium' | 'heavy', signs: string[] }`.

## Shared tables or separate tables per kind?

**Option A: shared `trackers` plus shared `tracker_entries` with a JSON `payload`.**

- One set of privacy, archive, rename and delete logic. The calendar layer, export and "delete account" each read one table.
- Adding a kind needs no migration, only a new payload type and screen.
- Weaker database constraints on the payload. Validation lives in the application, and queries over payload fields (for example average cycle length) are done in code or with JSON operators.
- If entries are encrypted at the application layer, the payload is encrypted as one blob anyway, so the database could not query inside it in any case.

**Option B: shared `trackers`, one entries table per kind** (`cycle_entries`, `medication_entries`, ...).

- Real columns, types and constraints per kind (for example `end >= start`, enum for level).
- Each new kind needs a migration and its own export and delete code paths.
- The calendar layer has to union several tables.

**Option C: fully separate tables per kind, including the tracker row.**

- Maximum freedom per kind, but privacy, archive and delete behaviour is duplicated and can drift apart.

## Recommendation

Use **Option A** while the kinds look alike: dated entries with a small kind-specific payload. The things that must behave the same everywhere (privacy settings, archive, delete with cascade, calendar mark, export) live in one place, which is where mistakes are most costly for sensitive data.

Keep Option B open as an escape hatch. If a future kind needs real queries or constraints on its fields (for example medication with doses and schedules, where reminders would query by time), give that kind its own entries table and keep the shared `trackers` table. Sharing the tracker row does not force sharing the entry row, so this can be decided per kind later without changing the privacy model.

## Rules that hold in every option

- Deleting a tracker deletes all of its entries (the prototype's dialog says so).
- Archiving keeps entries and removes the tracker from the calendar.
- Routes are `#/personal` and `#/personal/<trackerId>`. Neither, nor the browser tab title, contains the kind or the real name.
- Calendar cells, tooltips, tab titles and toasts use only the neutral or discreet name and the chosen icon.
