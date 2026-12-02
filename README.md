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
