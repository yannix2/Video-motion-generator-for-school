// Shared helpers for the teaser pages in src/teasers/.
// Everything is a pure function of t (seconds), so render.js can seek any frame.
(function () {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const p = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const eOutExpo = k => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
  const eOutBack = (k, s = 1.9) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
  const eInOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const eIn = k => k * k * k;
  const rnd = seed => { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); };
  const $ = id => document.getElementById(id);
  const show = (el, on) => { el.style.display = on ? 'block' : 'none'; return on; };

  // Split an element's text into masked words: <span class="w"><i>word</i></span>.
  // Returns the inner <i> elements to animate (mask reveal from below).
  function splitWords(el) {
    el.setAttribute('aria-label', el.textContent.trim());
    // wrap each word of each text node; inline tags like <em> stay intact around their words
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
          const i = document.createElement('i'); i.textContent = part; w.appendChild(i); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else walk(n);
    });
    walk(el);
    return [...el.querySelectorAll('.w > i')];
  }
  function splitChars(el) {
    const txt = el.textContent.trim();
    el.setAttribute('aria-label', txt);
    el.innerHTML = [...txt].map(c => `<span class="c" aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    return [...el.querySelectorAll('.c')];
  }
  // Mask reveal: each word rises from its baseline, staggered.
  function revealWords(words, t, t0, { stagger = 0.06, dur = 0.45, out = Infinity, outDur = 0.25 } = {}) {
    const ko = Number.isFinite(out) ? eIn(p(t, out, out + outDur)) : 0;
    words.forEach((w, i) => {
      const k = eOutExpo(p(t, t0 + i * stagger, t0 + i * stagger + dur));
      w.style.transform = `translateY(${(1 - k) * 110 - ko * 110}%)`;
    });
  }
  // Slow zoom/pan on a background div. kb = [s0, s1, x0, x1, y0, y1]; punch = scale kick at the start.
  function kenBurns(el, t, s, e, kb, punch = 0.1) {
    const k = eInOut(p(t, s, e)); const [s0, s1, x0, x1, y0, y1] = kb;
    const pk = 1 + punch * (1 - eOutExpo(p(t, s, s + 0.45)));
    el.style.opacity = 1;
    el.style.transform = `translate(${lerp(x0, x1, k)}px,${lerp(y0, y1, k)}px) scale(${lerp(s0, s1, k) * pk})`;
  }
  // Camera shake summed over impacts [[t0, amount], ...].
  function shake(t, hits, px = 18) {
    let a = 0; hits.forEach(([t0, amt]) => { const d = t - t0; if (d >= 0 && d < 0.35) a += amt * (1 - d / 0.35); });
    return `translate(${Math.sin(t * 93) * px * a}px,${Math.cos(t * 77) * px * a}px)`;
  }
  function flash(t, hits) {
    let f = 0; hits.forEach(([t0, a]) => { const d = t - t0; if (d >= 0 && d < 0.25) f = Math.max(f, a * (1 - d / 0.25)); });
    return f;
  }
  // Confetti burst on a 2D canvas context.
  function burst(ctx, t, t0, seed, cx, cy, n = 90, power = 1, colors = ['#00AEBC', '#66CED7', '#F5A623', '#FFFFFF', '#FFF6E9']) {
    const dt = t - t0; if (dt < 0 || dt > 2.6) return;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * Math.PI * 2, sp = (700 + rnd(seed + i * 3) * 1500) * power;
      const vx = Math.cos(a) * sp, vy = Math.sin(a) * sp - 500;
      const k = (1 - Math.exp(-2.2 * dt)) / 2.2;
      const x = cx + vx * k, y = cy + vy * k + 270 * dt * dt;
      const sz = 12 + rnd(seed + i * 5) * 20;
      ctx.save(); ctx.globalAlpha = clamp(1.6 - dt * 0.8); ctx.translate(x, y); ctx.rotate(dt * (4 + rnd(seed + i * 7) * 10));
      ctx.fillStyle = colors[i % colors.length];
      if (i % 3 === 0) { ctx.beginPath(); ctx.arc(0, 0, sz * 0.4, 0, 7); ctx.fill(); } else ctx.fillRect(-sz / 2, -sz / 5, sz, sz / 2.5);
      ctx.restore();
    }
  }
  function sparkles(ctx, t, alpha, color = '#66CED7') {
    for (let i = 0; i < 40; i++) {
      const x = rnd(i * 11) * 1080; let y = (rnd(i * 13) * 1920 - t * (60 + rnd(i) * 120)) % 1920; if (y < 0) y += 1920;
      ctx.globalAlpha = alpha * (0.5 + 0.5 * Math.sin(t * 6 + i)) * 0.8; ctx.fillStyle = i % 4 ? '#fff' : color;
      ctx.beginPath(); ctx.arc(x, y, 2 + rnd(i * 17) * 4, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Shared end card: seal, school name, a big line, date, follow + CTA. Call with d = t - start.
  function endCard(d, ids) {
    const g = id => document.getElementById(id);
    g(ids.bg).style.transform = `scale(${1.12 - 0.08 * eInOut(p(d, 0, 4))})`;
    const ks = p(d, 0.1, 0.5); g('seal').style.transform = `translateX(-50%) scale(${eOutBack(ks, 1.8)})`; g('seal').style.opacity = ks > 0 ? 1 : 0;
    const kn = p(d, 0.4, 0.75); g('school').style.opacity = kn;
    const kf = p(d, 1.2, 1.5); g('follow').style.opacity = kf;
    const kc = p(d, 1.35, 1.75); const pulse = d > 2 ? 1 + 0.035 * Math.sin((d - 2) * 6.5) : 1;
    g('cta').style.transform = `translateX(-50%) scale(${eOutBack(kc, 1.7) * pulse})`; g('cta').style.opacity = kc > 0 ? 1 : 0;
  }
  // Background layers from image paths; returns the divs (all start hidden).
  function bgLayers(root, srcs) {
    return srcs.map(src => { const d = document.createElement('div'); d.className = 'bg'; d.style.backgroundImage = `url(${src})`; root.appendChild(d); return d; });
  }
  // End card markup (static brand text only): seal, school, a big line, a sub line, follow + CTA.
  const CTA_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#0C2D4D" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="#0C2D4D" stroke="none"/></svg><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#0C2D4D"/><path d="M13.3 19.5v-6.1h2.1l.3-2.5h-2.4V9.4c0-.7.2-1.2 1.2-1.2h1.3V6c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.2-3.2 3.3v1.8H8.6v2.5h2.1v6.1z" fill="#F5A623"/></svg>';
  function mountEnd(root, line, sub) {
    root.innerHTML = `<div id="endbg" class="layer endbg"></div>
      <img id="seal" src="../../assets/brand/logo-seal.png" alt="">
      <div id="school">International Maarif Schools of Tunisia</div>
      <div id="endLine" class="t" style="top:800px;font-size:118px">${line}</div>
      <div id="endSub" class="t" style="top:950px;font-size:50px;font-weight:800;color:var(--tealL);letter-spacing:.06em">${sub}</div>
      <div id="follow">FOLLOW US</div>
      <div id="cta">${CTA_SVG}<span>@maariftn</span></div>`;
    return { line: splitWords(document.getElementById('endLine')), sub: document.getElementById('endSub') };
  }
  function endCardFull(d, parts) {
    endCard(d, { bg: 'endbg' });
    revealWords(parts.line, d, 0.6, { stagger: 0.08 });
    const k = p(d, 1.0, 1.3); parts.sub.style.opacity = k; parts.sub.style.transform = `translateY(${(1 - eOutExpo(k)) * 30}px)`;
  }
  // Diagonal colour bands sweeping across the frame, centred on cut time c (±dur).
  function wipeBands(ctx, t, c, colors = ['#134577', '#00AEBC'], dur = 0.22) {
    const k = p(t, c - dur, c + dur); if (k <= 0 || k >= 1) return;
    colors.forEach((col, i) => {
      const kk = eInOut(clamp(k * 1.15 - i * 0.12));
      const x = lerp(-2600, 1700, kk);
      ctx.fillStyle = col; ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 1500, 0); ctx.lineTo(x + 900, 1920); ctx.lineTo(x - 600, 1920); ctx.closePath(); ctx.fill();
    });
  }
  // Horizontal speed streaks (sports energy).
  function speedLines(ctx, t, alpha, color = '255,255,255') {
    if (alpha <= 0) return;
    for (let i = 0; i < 26; i++) {
      const y = rnd(i * 7) * 1920, len = 200 + rnd(i * 3) * 600, sp = 2600 + rnd(i * 5) * 2600;
      const x = ((rnd(i * 11) * 2400 + t * sp) % 2400) - 600;
      ctx.fillStyle = `rgba(${color},${alpha * (0.15 + rnd(i * 13) * 0.35)})`;
      ctx.fillRect(x, y, len, 3 + rnd(i * 17) * 5);
    }
  }
  // Paint splat: an organic blob that grows from (cx, cy).
  function splat(ctx, t, t0, seed, cx, cy, r, color, dur = 0.35) {
    const k = eOutExpo(p(t, t0, t0 + dur)); if (k <= 0) return;
    ctx.fillStyle = color; ctx.beginPath();
    const n = 28;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, wob = 0.75 + rnd(seed + i) * 0.5 + (i % 4 === 0 ? rnd(seed + i * 3) * 0.45 : 0);
      const x = cx + Math.cos(a) * r * wob * k, y = cy + Math.sin(a) * r * wob * k;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 10; i++) { // droplets
      const a = rnd(seed + i * 9) * Math.PI * 2, d = r * (1.1 + rnd(seed + i * 4) * 0.7) * k;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, (8 + rnd(seed + i) * 22) * k, 0, 7); ctx.fill();
    }
  }
  window.M = { wipeBands, speedLines, splat, bgLayers, mountEnd, endCardFull, clamp, p, lerp, eOutExpo, eOutBack, eInOut, eIn, rnd, $, show, splitWords, splitChars, revealWords, kenBurns, shake, flash, burst, sparkles, endCard };
})();
