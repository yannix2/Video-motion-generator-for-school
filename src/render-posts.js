// Screenshots every variant of a posts page to PNG.
// Usage: node src/render-posts.js [--page posts-pyjama.html] [--out output/posts/pyjama]
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => { if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1]]); return a; }, []));
const root = path.resolve(__dirname, '..');
const pageFile = args.page || 'posts-pyjama.html';
const outDir = path.resolve(root, args.out || 'output/posts/pyjama');
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => { console.error('PAGE ERROR:', e.message); process.exitCode = 1; });
  const url = 'file://' + path.join(__dirname, pageFile);
  await page.goto(url);
  const variants = await page.evaluate(() => window.VARIANTS);
  for (const v of variants) {
    await page.goto(url + '?v=' + v);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...document.images].every(i => i.complete));
    await page.evaluate(() => Promise.all([...document.querySelectorAll('.bg')].map(d => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = getComputedStyle(d).backgroundImage.slice(5, -2); }))));
    await page.waitForTimeout(150);
    await page.locator('#c').screenshot({ path: path.join(outDir, `${v}.png`) });
    console.log('wrote', v);
  }
  await browser.close();
})();
