# Road to 26.2: notes for Claude

Raahul's marathon training app. Static page, no build step, no frameworks.

## Layout
- `index.html` markup only. `css/app.css` styles. Scripts load in this order and share globals: `js/plan.js`, `js/data.js`, `js/views.js`, `js/app.js`.
- `data/activities.json`: runs, written by `scripts/sync.mjs` from Intervals.icu (Garmin source). The script upserts by `id` with a 30-day lookback and never drops old runs. Don't hand-edit except to fix a bad record.
- `data/feed.json`: Meanwhile feed. `{"items":[{"d":"YYYY-MM-DD","ic":"one emoji or 2 letters","t":"title","b":"one line"}]}`. Newest first, keep about 10.
- Browser-only data (efforts, places, Truffle tags, manual logs) lives in localStorage and the JSON backup.
- `data/plan.json` (next 8 days, paces, odds) and the Intervals.icu workout push come from `scripts/planner.mjs`, which runs `js/plan.js` in Node. Keep `js/plan.js` free of DOM calls at load time.
- `data/settings.json` feeds the sync and the public page. Change goal or dates there too.
- `PLACES` exists in both `js/data.js` and `scripts/sync.mjs`. Change both together.

## Common asks
- **"Update my feed" / weekly check-in:** search Gmail for race confirmations, results, registration deadlines and race promos since the newest feed date. Add items to `data/feed.json`. The repo is public: no order numbers, payment details, hotel or travel bookings, or anyone else's info.
- **"Add a race":** edit `RACES` in `js/plan.js` (id, n, d, mi, where, st, plan, mode, url, note). Status: reg, want, lottery, idea, skip.
- **Morning check-in (scheduled):** read `data/plan.json` for today and report the session and paces in two lines.
- **"How did March go?":** read `data/activities.json`; answer with numbers, denominators and dates. Never estimate a number that isn't in the data.
- **Code changes:** edit the right file in `js/`. Test with `python3 -m http.server` and load `#today`, `#plan`, `#lab`, `#wrapped`. Run `node scripts/lint.mjs` before committing.

## Rules
- Commit with a clear message; ask before pushing anything other than `data/`.
- Never commit raw GPS coordinates, API keys or tokens.
- No em dashes in copy (the lint check enforces it). Contractions are fine.
- Running advice in the app is not medical advice. Pain that lasts gets a real exam.
