# Trackman practice log

A dashboard for daily TrackMan practice at 5 Iron Golf. Next.js, statically built from the files in `data/`. No database, no API keys.

## What's in it

- **Overview**: the bag ladder (every shot, average and target distance by club), a club-by-club table with changes since the last session, and what stood out.
- **Club pages**: carry shot by shot, trends over time (carry, total, spread, hit %, from target, spin, launch, smash, speeds), every shot, and dispersion screenshots.
- **Compare**: two clubs on one day, or one club on two days.
- **Dispersion**: gallery of TrackMan dispersion screenshots.
- **Drills and goals**: a 90-minute plan and drills generated from the latest session, plus goal progress.

## Adding a session

1. Append the new rows to `data/shots.csv`. One row per shot:
   `date,club,shot,club_speed_mph,attack_angle_deg,ball_speed_mph,launch_angle_deg,spin_rpm,carry_yds,total_yds,apex_ft`
   Leave a cell empty when the app shows "–" (TrackMan sometimes can't read club speed or attack angle).
2. Append one row per club to `data/club-summary.csv` from the app's session summary (target distance, hit %, from target).
3. Add a line for the day to `data/sessions.json` (title, focus, notes).
4. Optional: drop dispersion screenshots in `public/dispersion/YYYY-MM-DD/`, named by club slug and measure: `7i-carry.jpg`, `7i-total.jpg`. Slugs are `driver`, `4h`, `5i`, `7i`, `50`, `52`, `58`. Crop to just the map first.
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
