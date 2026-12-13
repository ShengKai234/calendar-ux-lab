# Personal records: data model

The prototype keeps several personal-record **trackers** per user. Several trackers of the same kind are allowed (for example two separate cycle trackers), each with its own entries, estimate and calendar mark. Today only the `cycle` kind exists and is offered in the UI. See `src/lib/trackers.ts` for the typed version and `tests/trackers.test.ts` for the rules.

## Decision: option B

**Option B was chosen: one shared `trackers` table, and one entries table per kind** (`cycle_entries` now, `<kind>_entries` later).

Why: the things that must behave the same for every kind (privacy settings, archive, delete, calendar mark) live in one place, while each kind keeps real columns, types and constraints for its own data instead of a JSON blob.

### `trackers` (shared)

| column | notes |
| --- | --- |
| `id` | opaque, random-looking (for example `t1a2b`); appears in the address bar, so it never contains the kind |
| `user_id` | owner |
| `kind` | `cycle` today; decides which entries table the tracker uses |
| `name_enc` | a neutral name the user picks (suggested as "<neutral> <n>", lowest free number). Required, and unique per user among active and archived trackers (trimmed, case and space insensitive; uniqueness is checked in the app, because the stored value is encrypted). Shown everywhere: list, page title, tab, calendar |
| `icon_enc` | one emoji, stored app-encrypted like the name, never in plaintext. New trackers get a random one from a curated neutral pool, avoiding emoji the user's other trackers use; the user can set any single emoji (exactly one grapheme cluster, validated in the app) |
| `show_on_calendar` | draw a neutral mark on the calendar. **Default off** |
| `reauth_on_open` | ask for password or passkey every time the tracker is opened. **Default off** |
| `archived` | hidden from the active list and from the calendar; entries are kept |
| `show_estimate` | cycle: show the next-start estimate |

### `cycle_entries`

| column | notes |
| --- | --- |
| `id` | opaque |
| `tracker_id` | foreign key to `trackers`, `ON DELETE CASCADE` |
| `start` | date, required |
| `end` | date, optional; empty means ongoing. Check: `end >= start` |
| `flow` | optional: `light` / `medium` / `heavy` (shown as 少 / 中 / 多); null when not picked |
| `symptoms` | subset of `tired`, `headache`, `cramps`, `mood` (array or join table) |
| `note` | optional, short free text |

Rule: entries of one tracker must not overlap (an ongoing entry counts as running forever). Entries of different trackers may overlap. In SQL this is an exclusion constraint on `(tracker_id, daterange(start, end, '[]'))`; the prototype checks it in `saveCycleEntry`.

The estimate is a plain average of past start-to-start intervals, plus or minus two days, labelled as for reference only and not usable for contraception or medical decisions.

### How a future kind adds its own table

1. Add the kind to `TrackerKind` and to the enabled list.
2. Add a typed entry interface and a `<kind>_entries` table with `tracker_id ... ON DELETE CASCADE` plus the columns that kind needs (for example doses and times for medication).
3. Add the kind's detail screen. The tracker list, privacy settings, archive, rename, delete and calendar layer already work on the shared `trackers` row.
4. Teach "delete tracker", export and "delete account" about the new table (deleting the tracker row cascades to it).

The cost of option B is this per-kind work, and that the calendar layer unions the entries tables. The alternative considered was a shared `tracker_entries` table with a JSON payload: less work per kind, but weaker constraints and no way to query inside the payload.

## Rules that hold for every kind

- Deleting a tracker deletes all of its entries (the prototype's dialog says so).
- Archiving keeps entries and removes the tracker from the calendar.
- Routes are `#/personal` and `#/personal/<trackerId>`. Neither contains the kind. The user is asked to keep the name neutral because it can be seen on screen; the app never shows the kind in names, routes or tab titles itself.
- Calendar cells, tooltips, tab titles and toasts use only the tracker's name and emoji.
