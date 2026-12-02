// Renders src/reel.html frame-by-frame with Playwright and encodes an MP4 with ffmpeg.
// Usage: node src/render.js [--page reel.html] [--out output/reel.mp4] [--fps 30] [--audio assets/audio/music.mp3] [--stills 0.5,4,27]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => {
  if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1]]); return a; }, []));
const root = path.resolve(__dirname, '..');
const out = path.resolve(root, args.out || 'output/reel.mp4');
const fps = Number(args.fps || 30);
const pageFile = args.page || 'reel.html';
const fade = Number(args.fade || 0.6);
const ss = args.ss ? String(Number(args.ss)) : null; // audio start offset in seconds
const audio = args.audio === 'none' ? null : path.resolve(root, args.audio || 'assets/audio/soundtrack.wav');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('PAGE ERROR:', e.message); process.exitCode = 1; });
  await page.goto('file://' + path.join(__dirname, pageFile));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every(i => i.complete));
  // preload background images
  await page.evaluate(() => Promise.all((window.PRELOAD || [1,2,3,4,5].map(n => `../assets/keyframes/k${n}.png`)).map(src => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = src; }))));
  const duration = await page.evaluate(() => window.DURATION);

  if (args.stills) { // quick preview frames
    fs.mkdirSync(path.join(root, 'output/stills'), { recursive: true });
    for (const s of args.stills.split(',').map(Number)) {
      await page.evaluate(t => window.render(t), s);
      await page.screenshot({ path: path.join(root, `output/stills/${path.basename(pageFile, '.html')}-t${String(s).replace('.', '_')}.jpg`), type: 'jpeg', quality: 85 });
    }
    await browser.close(); return;
  }

  fs.mkdirSync(path.dirname(out), { recursive: true });
  const ff = ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-'];
  if (audio) { if (ss) ff.push('-ss', ss); ff.push('-i', audio); }
  ff.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart');
  if (audio) ff.push('-af', `loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=out:st=${duration - fade}:d=${fade}`, '-c:a', 'aac', '-b:a', '192k', '-shortest');
  ff.push('-t', String(duration), out);
  const enc = spawn('ffmpeg', ff, { stdio: ['pipe', 'ignore', 'inherit'] });

  const total = Math.round(duration * fps);
  for (let f = 0; f < total; f++) {
    await page.evaluate(t => window.render(t), f / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
    if (!enc.stdin.write(buf)) await new Promise(r => enc.stdin.once('drain', r));
    if (f % 60 === 0) process.stdout.write(`frame ${f}/${total}\n`);
  }
  enc.stdin.end();
  await new Promise(r => enc.on('close', r));
  await browser.close();
  console.log('done ->', out);
})();
