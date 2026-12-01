# Trackman practice log

A dashboard for daily TrackMan practice at 5 Iron Golf. Next.js, statically built from the files in `data/`. No database, no API keys.

## What's in it

- **Overview**: the bag ladder (every shot, average and target distance by club), a club-by-club table with changes since the last session, and what stood out.
- **Club pages**: carry shot by shot, trends over time (carry, total, spread, hit %, from target, spin, launch, smash, speeds), every shot, and a drawn dispersion map.
- **Compare**: two clubs on one day, or one club on two days.
- **Dispersion**: a drawn map for every club and day (distance across, left/right miss up and down), with carry/total toggle, average, target and a typical-spread ellipse.
- **Drills and goals**: a 90-minute plan and drills generated from the latest session, plus goal progress.

## Adding a session

1. Append the new rows to `data/shots.csv`. One row per shot:
   `date,club,shot,club_speed_mph,attack_angle_deg,ball_speed_mph,launch_angle_deg,spin_rpm,carry_yds,total_yds,apex_ft`
   Leave a cell empty when the app shows "–" (TrackMan sometimes can't read club speed or attack angle).
2. Append one row per club to `data/club-summary.csv` from the app's session summary (target distance, hit %, from target).
3. Add a line for the day to `data/sessions.json` (title, focus, notes).
4. Add the side-to-side miss for each shot to `data/dispersion.csv` (`date,club,shot,side_carry_yds,side_total_yds`, negative = left). The TrackMan shot table doesn't include it, so it is read off the app's dispersion screenshots. Optional: keep the screenshots in `public/dispersion/YYYY-MM-DD/` as the source (`7i-carry.jpg`, `7i-total.jpg`); the site no longer shows them.
5. Themes: pick one in the left rail (Turf, Midnight, Graphite, Plum, Daylight). Colours live in `src/app/globals.css` under `:root[data-theme=...]`.
5. Commit and push. Vercel rebuilds automatically.

Club names must match `data/clubs.json`. The app's "60° Wedge" is the 58° wedge here.

## Goals

Edit `data/goals.json`. Supported metrics: `hit_pct`, `from_target`, `carry_sd`, `carry`, `total`, `spin`, `smash`. Direction is `up` (at least) or `down` (at most).

## Run it locally

```bash
npm install
npm run dev
```

## Deploy

Import the repo in Vercel. The framework is detected as Next.js and the defaults work.


## Layout

Left rail lists every club with its carry, hit % and distance off target. **Today** shows tomorrow's 90-minute plan, goals and the bag ladder. **Range** plots the whole bag on one map. Each club page has Overview, Shots, Trend, Dispersion and Drills tabs. Default look is Graphite; pick other themes in the rail.
