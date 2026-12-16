# Road to 26.2: notes for Claude

Raahul's marathon training app. One static page (`index.html`) plus data files. No build step.

## How it fits together
- `data/activities.json`: runs. Written nightly by `.github/workflows/sync.yml` from Intervals.icu (which syncs from Garmin). Don't hand-edit except to fix a bad record.
- `data/feed.json`: the "Meanwhile" feed on the Today tab. `{"items":[{"d":"YYYY-MM-DD","ic":"one emoji or 2 letters","t":"title","b":"one line"}]}`. Newest first, keep about 10.
- Effort scores, places, Truffle tags and manual logs live in the browser (localStorage) and in the JSON backup from Log, Export.
- The plan, paces, grades, tidbits and Wrapped all recompute in the browser from those inputs.

## Common asks
- **"Update my feed" / weekly check-in:** search Gmail for race confirmations, results, registration deadlines and race-related promos since the last feed date. Add items to `data/feed.json`. Never copy order numbers, payment details or anyone else's info.
- **"Add a race":** edit the `RACES` array in `index.html` (id, n, d, mi, where, st, plan, mode, url, note). Status values: reg, want, lottery, idea, skip.
- **"How did March go?":** read `data/activities.json` and answer with numbers, denominators and dates. Never estimate a number that isn't in the data.
- **Code changes:** keep it one file, no frameworks. Test by serving locally (`python3 -m http.server`) and loading `#today`, `#plan`, `#lab`, `#wrapped`.

## Rules
- Commit with a clear message; ask before pushing anything other than `data/`.
- No em dashes in copy. Contractions are fine.
- Running advice in the app is not medical advice. Pain that lasts gets a real exam.
