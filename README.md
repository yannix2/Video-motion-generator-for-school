# School reel generator

Code-driven motion graphics for vertical (1080×1920) school reels: AI keyframes + kinetic typography, rendered frame-by-frame with Playwright and encoded with ffmpeg.

## Current reel: "Big Week" teaser (10–16 Dec)
- `output/maarif-big-week-teaser.mp4` — 30 s, 30 fps, H.264 + AAC
- `output/cover.jpg` — cover frame

## How it works
| Part | Tool |
|---|---|
| Keyframes (`assets/keyframes/k1..k5.png`) | Canva AI image generation |
| Music (`assets/audio/music.mp3` → `soundtrack.wav`) | ElevenLabs Music via Higgsfield, re-edited so the drop lands on frame 0 |
| Animation, text, transitions, end card | `src/reel.html` (one `render(t)` function = the whole timeline) |
| Rendering | `src/render.js` (Playwright → ffmpeg) |

Scene cuts are snapped to the music's beat grid (123 BPM): `B(k)` in `reel.html` returns the time of beat `k`.

## Edit & re-render
1. Change text/dates/images in the `EVENTS` array in `src/reel.html`.
2. Preview stills: `node src/render.js --stills 1,5,27`  (→ `output/stills/`)
3. Full render: `node src/render.js --out output/reel.mp4` (~4 min)

Brand: Maarif Teal `#00AEBC`, Navy `#134577`, Deep Navy `#0C2D4D`, Amber `#F5A623` (CTA only), Montserrat.

## Pyjama Day + Movie Marathon (Fri 11 Dec)
- Reel: `src/pyjama.html` → `node src/render.js --page pyjama.html --out output/maarif-pyjama-movie-day.mp4 --fade 1.5` (23.5s, reuses `assets/audio/soundtrack.wav`).
- Photo posts: `src/posts-pyjama.html` → `node src/render-posts.js` writes `output/posts/pyjama/*.png` (single post EN/FR, 5-slide carousel, story).
- Images: `assets/pyjama/p1..p4` (Canva AI, 1080×1920).
- Captions + posting plan: `content/2026-12-11-pyjama-movie-day.md`.
- `render.js` now takes `--page` and `--fade`; pages can set `window.PRELOAD` for their images.

## Run it on your own computer
Needs Node 20+ and ffmpeg on the PATH (Windows: `winget install Gyan.FFmpeg`).
```
npm install
npx playwright install chromium
npm run posts      # output/posts/pyjama/*.png
npm run pyjama     # output/maarif-pyjama-movie-day.mp4 (~4 min)
npm run teaser     # output/maarif-big-week-teaser.mp4
```
Quick previews of a reel without a full render: `node src/render.js --page pyjama.html --stills 1.3,5.5,13.5` writes `output/stills/` (git-ignored).

## Event teasers (4 styles) + Facebook detail posts
Each teaser is its own page in `src/teasers/`, sharing `src/lib/motion.js` (word mask reveals, wipes, splats, end card) and `src/lib/base.css`.

| Teaser | Style | Render |
|---|---|---|
| Soccer tournament | sports broadcast: slanted type, scoreboard, speed lines | `npm run soccer` |
| Teachers vs Students | face-off: diagonal split, VS slam, vote bars | `npm run volleyball` |
| Year 9 farm trip | travel: POV hook, boarding pass, stamp, map pin | `npm run farm` |
| Arts Day | paint splash: giant counter, 7-item rapid list | `npm run arts` |

Hook rules (from the short-form-video / viral-hooks skills): hook text on screen from frame 1, an open question closed at the end, a visual change every 1–2 s, text inside the 9:16 safe area (bottom 320 px and right 120 px kept clear). Cuts are snapped to the music's bars: `sports.mp3` is 128 BPM with bars at 0.7 s + n·1.875 s, and `soundtrack.wav` is 123 BPM with bars at 0.401 s + n·1.951 s. `--ss` picks a start offset that is a whole number of bars.

Facebook detail posts (EN + FR, 1080×1350): `npm run event-posts` writes `output/posts/events/`. Captions: `content/2026-12-event-week-facebook-details-and-teasers.md`.
