# Road to 26.2

Raahul's adaptive marathon plan, run log and Wrapped. Live version also runs as a Claude artifact; this repo is the self-updating copy.

## Set up (once, about 10 minutes)
1. **Intervals.icu:** make a free account, connect Garmin Connect, then Settings, Developer Settings: copy your API key and athlete ID.
2. **This repo:** Settings, Secrets and variables, Actions. Add `INTERVALS_API_KEY` and `INTERVALS_ATHLETE_ID`.
3. **Hosting:** Settings, Pages, deploy from `main`, root. Heads up: a Pages site from a public repo is public. Keep the repo private (Pages on private repos needs GitHub Pro) or keep using the Claude artifact for the private view.
4. Run the **Sync runs** workflow once by hand (Actions tab, Run workflow).

## Day to day
- Run with Garmin. It reaches Intervals.icu, the Action pulls it overnight, the page updates on next load.
- Add effort scores in the title (`easy e4`, `tempo effort 7`) and they get read automatically.
- Ask Claude (Claude Code in this repo) for anything else: see `CLAUDE.md`.

## Files
| Path | What |
|---|---|
| `index.html` | The whole app |
| `data/activities.json` | Synced runs |
| `data/feed.json` | Meanwhile feed |
| `scripts/sync.mjs` | Intervals.icu pull |
| `.github/workflows/sync.yml` | Nightly sync |
