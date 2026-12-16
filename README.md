# Road to 26.2

Raahul's adaptive marathon plan, run log and chapter recaps (Wrapped). Also runs as a private Claude artifact; this repo is the self-updating copy.

**Live page:** https://raahul2211.github.io/running/ (after Pages is on: Settings, Pages, deploy from `main`, root).

## How runs get here
Garmin watch, then Garmin Connect, then Intervals.icu (free), then a GitHub Action twice a day (about 6:17 am and 6:17 pm Philly time), then `data/activities.json`, then the page.
Need it sooner? Actions, Sync runs, Run workflow.

Strava can't be the source: its API needs a paid subscription, and Intervals.icu isn't allowed to pass Strava activities on. Keep Garmin connected in Intervals.icu.

## Set up (done once)
1. Intervals.icu: connect Garmin Connect, tick Download activities.
2. Repo secrets: `INTERVALS_API_KEY`, `INTERVALS_ATHLETE_ID`.
3. Settings, Pages: deploy from `main`, root.

## Privacy
This repo is public. The sync never stores GPS coordinates: each run's start is snapped to a named spot (Kelly Drive, Penn Park, and so on) or left blank if it's not near one. Run titles, times, heart rate and the training plan are visible to anyone. Effort scores and tags added in the browser stay in that browser until you export a backup.

## Files
| Path | What |
|---|---|
| `index.html` | Page markup |
| `css/app.css` | Styles |
| `js/plan.js` | Plan engine: VDOT, races, fitness, weeks, grading |
| `js/data.js` | Travel, places, tidbits, feed, import, export, storage |
| `js/views.js` | Rendering, Wrapped, routing |
| `js/app.js` | Log form, events, motion, boot |
| `data/activities.json` | Synced runs (upserted, never wiped) |
| `data/feed.json` | Meanwhile feed |
| `scripts/sync.mjs` | Intervals.icu pull |
| `scripts/lint.mjs` | Style check (no em dashes) |
| `.github/workflows/` | Twice-daily sync, style check on push |

## Backups
Browser-only data (efforts, places, Truffle tags, manual logs) lives in localStorage for one browser. Export a JSON backup from Log before big changes; the Today feed reminds you after two weeks.
