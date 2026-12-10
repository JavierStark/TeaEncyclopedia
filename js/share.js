/* Share tags: a tea's brewing card drawn as an image, in the style of the page (a Meiji export tea label).
   Two sizes: "card" (1080 x 1350, for sending as a photo) and "og" (1200 x 630, the link preview that
   tools/build_share.py renders for every tea). Both are drawn by this file, so the two always match. */
(function () {
  "use strict";

  const C = {
    paper: "#f3ecdc", paper2: "#f8f2e4", ink: "#2a2118", ink2: "#5a4b38", ink3: "#8a7a60", hair: "#d6c9ac",
    oxblood: "#7a2a1d", indigo: "#1f2a44", vermilion: "#b8432f", cream: "#f6eddb", gold: "#e3c77d",
  };
  const F = {
    display: '"IM Fell English", "Iowan Old Style", Palatino, Georgia, serif',
    caps: '"IM Fell English SC", "IM Fell English", Palatino, Georgia, serif',
    text: '"Libre Caslon Text", "Iowan Old Style", "Palatino Linotype", Georgia, serif',
  };
  const SIZES = { card: [1080, 1350], og: [1200, 630] };
  const BOLT = new Path2D("M13.5 2 4.5 13.5h6.2L9.5 22l9-11.6h-6.2z"); // 24 x 24, as in the page
  const LEAF = new Path2D("M32 6C18 18 14 30 18 42c3 9 10 14 14 16 4-2 11-7 14-16 4-12 0-24-14-36z"); // 64 x 64, the brand
  const PIN = new Path2D("M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"); // 24 x 24

  let fontsReady = null;
  function loadFonts() {
    if (!fontsReady) {
      fontsReady = document.fonts && document.fonts.load
        ? Promise.all(['40px "IM Fell English"', '40px "IM Fell English SC"', '40px "Libre Caslon Text"', 'italic 40px "Libre Caslon Text"']
          .map((f) => document.fonts.load(f).catch(() => null))).then(() => document.fonts.ready)
        : Promise.resolve();
    }
    return fontsReady;
  }

  // ---------- Text helpers ----------
  const font = (ctx, size, fam, style = "") => { ctx.font = `${style} ${size}px ${fam}`.trim(); };
  // Canvas letter-spacing is not in every browser, so spaced caps are drawn one character at a time
  function spacedWidth(ctx, s, sp) { return [...s].reduce((w, ch) => w + ctx.measureText(ch).width + sp, 0) - (s ? sp : 0); }
  function spaced(ctx, s, x, y, sp) {
    for (const ch of s) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + sp; }
    return x;
  }
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean), lines = [];
    let line = "";
    for (const w of words) {
      const t = line ? line + " " + w : w;
      if (line && ctx.measureText(t).width > maxW) { lines.push(line); line = w; } else line = t;
    }
    if (line) lines.push(line);
    return lines;
  }
  // The largest size (from max down to min) at which the text fits in maxLines lines
  function fit(ctx, text, fam, maxW, maxLines, max, min, style = "") {
    for (let s = max; s >= min; s -= 2) {
      font(ctx, s, fam, style);
      const lines = wrap(ctx, text, maxW);
      if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { size: s, lines };
    }
    font(ctx, min, fam, style);
    let lines = wrap(ctx, text, maxW);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      let last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + "…").width > maxW) last = last.slice(0, -1).trimEnd();
      lines[maxLines - 1] = last + "…";
    }
    return { size: min, lines };
  }

  // ---------- Pieces ----------
  function bolts(ctx, x, y, size, lvl) { // y = vertical centre
    const k = size / 24;
    for (let i = 1; i <= 4; i++) {
      ctx.save();
      ctx.translate(x + (i - 1) * (size + size * 0.05), y - size / 2);
      ctx.scale(k, k);
      ctx.lineJoin = "round";
      if (i <= lvl) { ctx.fillStyle = C.vermilion; ctx.fill(BOLT); ctx.strokeStyle = C.oxblood; ctx.lineWidth = 1.3; ctx.stroke(BOLT); }
      else { ctx.globalAlpha = 0.55; ctx.strokeStyle = C.ink3; ctx.lineWidth = 1.3; ctx.stroke(BOLT); }
      ctx.restore();
    }
    return 4 * size + 3 * size * 0.05;
  }
  function leaf(ctx, x, y, size) {
    const k = size / 64;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = C.oxblood; ctx.fill(LEAF);
    ctx.strokeStyle = C.paper2; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(32, 14); ctx.lineTo(32, 54); ctx.stroke();
    ctx.restore();
  }
  function pin(ctx, x, y, size, color) {
    const k = size / 24;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke(PIN);
    ctx.beginPath(); ctx.arc(12, 10, 2.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function rect(ctx, x, y, w, h, lw, color) { ctx.lineWidth = lw; ctx.strokeStyle = color; ctx.strokeRect(x + lw / 2, y + lw / 2, w - lw, h - lw); }
  // The label's border: a double vermilion rule with a hairline outside it
  function labelBorder(ctx, x, y, w, h, u) {
    rect(ctx, x - 4 * u, y - 4 * u, w + 8 * u, h + 8 * u, 1.2 * u, C.vermilion);
    rect(ctx, x, y, w, h, 1.4 * u, C.vermilion);
    rect(ctx, x + 3.2 * u, y + 3.2 * u, w - 6.4 * u, h - 6.4 * u, 1.4 * u, C.vermilion);
  }
  function hline(ctx, x1, x2, y, lw, color) { ctx.fillStyle = color; ctx.fillRect(x1, y - lw / 2, x2 - x1, lw); }
  // A heading between two rules:  ———— BREWING ————
  function ruledHead(ctx, text, cx, y, x1, x2, size, sp, color, lw) {
    font(ctx, size, F.caps); ctx.fillStyle = color; ctx.textBaseline = "middle";
    const w = spacedWidth(ctx, text, sp), gap = size * 0.6;
    spaced(ctx, text, cx - w / 2, y, sp);
    hline(ctx, x1, cx - w / 2 - gap, y, lw, color);
    hline(ctx, cx + w / 2 + gap, x2, y, lw, color);
    ctx.textBaseline = "alphabetic";
  }

  // One brewing figure: label, value with its unit, and the small line under it
  function stat(ctx, x, y, w, h, bg, st, S) {
    ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
    const cx = x + w / 2;
    ctx.fillStyle = C.cream; ctx.textBaseline = "alphabetic";
    font(ctx, S.lbl, F.caps); ctx.globalAlpha = 0.85;
    const lw = spacedWidth(ctx, st.lbl, S.lbl * 0.22);
    spaced(ctx, st.lbl, cx - lw / 2, y + h * 0.24, S.lbl * 0.22);
    ctx.globalAlpha = 1;
    // value, shrunk until value + unit fit the block
    let vs = S.val, vw, uw;
    const unit = st.unit ? (/^°/.test(st.unit) ? st.unit : " " + st.unit) : "";
    for (; vs > S.val * 0.45; vs -= 2) {
      font(ctx, vs, F.display); vw = ctx.measureText(st.val).width;
      font(ctx, vs * 0.55, F.display); uw = ctx.measureText(unit).width;
      if (vw + uw <= w - S.lbl * 1.2) break;
    }
    const vy = y + h * 0.66, vx = cx - (vw + uw) / 2;
    font(ctx, vs, F.display); ctx.fillText(st.val, vx, vy);
    font(ctx, vs * 0.55, F.display); ctx.fillText(unit, vx + vw, vy);
    if (st.sub) {
      const sub = fit(ctx, st.sub, F.text, w - S.sub, 1, S.sub, S.sub * 0.7, "italic");
      ctx.globalAlpha = 0.85; ctx.textAlign = "center";
      ctx.fillText(sub.lines[0], cx, y + h * 0.87);
      ctx.textAlign = "left"; ctx.globalAlpha = 1;
    }
    if (st.gen) { font(ctx, S.lbl, F.text); ctx.fillStyle = C.gold; ctx.fillText("*", x + w - S.lbl * 0.9, y + S.lbl * 1.1); }
  }

  // ---------- The whole tag ----------
  const LAYOUT = {
    card: { u: 2.6, inset: 30, pad: 92, brand: 50, meta: 36, name: [136, 70, 3], aka: 34, caf: 36, statH: 400, val: 120, lbl: 30, sub: 30, head: 30, region: 36, url: 30, gap: 46, dot: true },
    og: { u: 1.6, inset: 18, pad: 58, brand: 30, meta: 23, name: [80, 46, 2], aka: 0, caf: 23, statH: 196, val: 66, lbl: 17, sub: 18, head: 17, region: 22, url: 19, gap: 20 },
  };

  function draw(ctx, d, kind) {
    const [W, H] = SIZES[kind], L = LAYOUT[kind], u = L.u;
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    // page frame: a hairline, then the double rule, the inside in the card's lighter paper
    const i0 = L.inset;
    ctx.fillStyle = C.paper2; ctx.fillRect(i0 + 4 * u, i0 + 4 * u, W - 2 * i0 - 8 * u, H - 2 * i0 - 8 * u);
    labelBorder(ctx, i0 + 4 * u, i0 + 4 * u, W - 2 * i0 - 8 * u, H - 2 * i0 - 8 * u, u);

    const x1 = L.pad, x2 = W - L.pad, cw = x2 - x1, cx = W / 2;

    // Masthead: leaf + name of the site (and, on the wide preview, the address on the right)
    let top;
    font(ctx, L.brand, F.display);
    const brandW = L.brand * 0.95 + L.brand * 0.3 + ctx.measureText("Tea Encyclopedia").width;
    const by = i0 + 4 * u + L.brand * (kind === "og" ? 1.55 : 1.9);
    const bx = kind === "og" ? x1 : cx - brandW / 2;
    leaf(ctx, bx, by - L.brand * 0.8, L.brand * 0.95);
    ctx.fillStyle = C.ink; ctx.fillText("Tea Encyclopedia", bx + L.brand * 1.25, by);
    if (kind === "og") {
      font(ctx, L.url, F.caps); ctx.fillStyle = C.ink2;
      const w = spacedWidth(ctx, d.site, L.url * 0.1);
      spaced(ctx, d.site, x2 - w, by - L.brand * 0.12, L.url * 0.1);
    }
    const ry = by + L.brand * 0.6;
    hline(ctx, x1, x2, ry, 1.4 * u, C.ink); hline(ctx, x1, x2, ry + 3.4 * u, 1.4 * u, C.ink);
    top = ry + 3.4 * u;
    let bottom = H - i0 - 4 * u - L.gap;
    if (kind === "card") { // the address at the foot, so a photo of the tag leads back to the page
      const fy = H - i0 - 4 * u - L.url * 2.4;
      hline(ctx, x1, x2, fy - L.url * 1.5, 1.2 * u, C.ink);
      font(ctx, L.url, F.caps); ctx.fillStyle = C.ink2;
      const w = spacedWidth(ctx, d.site, L.url * 0.12);
      spaced(ctx, d.site, cx - w / 2, fy + L.url * 0.35, L.url * 0.12);
      bottom = fy - L.url * 1.5;
    }

    // The middle: measured first, then centred between masthead and foot. Optional lines go if it is too tall.
    const name = fit(ctx, d.name, F.display, cw, L.name[2], L.name[0], L.name[1]);
    const nameLH = name.size * 1.04;
    const aka = L.aka && d.aka ? fit(ctx, d.aka, F.text, cw, 2, L.aka, L.aka * 0.8, "italic") : null;
    const items = [];
    items.push({ h: L.meta * 1.1, draw: (y) => {
      font(ctx, L.meta, F.caps); ctx.fillStyle = C.oxblood;
      const sp = L.meta * 0.12, a = `No. ${d.no}   ·   `, b = [d.typeLabel, d.country].filter(Boolean).join("  ·  ");
      // the link preview leaves out the type's coloured dot: shrunk to a small palette PNG it lost its colour
      const dot = L.dot ? L.meta * 0.42 : 0, dg = L.dot ? L.meta * 0.35 : 0, wa = spacedWidth(ctx, a, sp), wb = spacedWidth(ctx, b, sp);
      let x = cx - (wa + dot + dg + wb) / 2, yb = y + L.meta * 0.85;
      x = spaced(ctx, a, x, yb, sp);
      if (dot) { ctx.fillStyle = d.typeColor; ctx.beginPath(); ctx.arc(x + dot / 2, yb - L.meta * 0.3, dot / 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = C.oxblood; spaced(ctx, b, x + dot + dg, yb, sp);
    } });
    items.push({ h: name.lines.length * nameLH, draw: (y) => {
      font(ctx, name.size, F.display); ctx.fillStyle = C.ink; ctx.textAlign = "center";
      name.lines.forEach((l, i) => ctx.fillText(l, cx, y + nameLH * (i + 0.8)));
      ctx.textAlign = "left";
    } });
    if (aka) items.push({ opt: 1, h: aka.lines.length * aka.size * 1.3, tight: true, draw: (y) => {
      font(ctx, aka.size, F.text, "italic"); ctx.fillStyle = C.ink2; ctx.textAlign = "center";
      aka.lines.forEach((l, i) => ctx.fillText(l, cx, y + aka.size * (1.3 * i + 1)));
      ctx.textAlign = "left";
    } });
    if (d.caf) items.push({ h: L.caf * 1.4, draw: (y) => {
      const k = "Caffeine", sp = L.caf * 0.14, bs = L.caf * 1.25, mid = y + L.caf * 0.7;
      font(ctx, L.caf * 0.92, F.caps); const kw = spacedWidth(ctx, k, sp);
      font(ctx, L.caf, F.text, "italic"); const lab = d.caf.label + (d.caf.gen ? "*" : ""), lw = ctx.measureText(lab).width;
      const gap = L.caf * 0.55, bw = 4 * bs + 3 * bs * 0.05;
      let x = cx - (kw + gap + bw + gap + lw) / 2;
      ctx.textBaseline = "middle";
      font(ctx, L.caf * 0.92, F.caps); ctx.fillStyle = C.oxblood; x = spaced(ctx, k, x, mid + L.caf * 0.04, sp) + gap;
      x += bolts(ctx, x, mid, bs, d.caf.lvl) + gap;
      font(ctx, L.caf, F.text, "italic"); ctx.fillStyle = C.ink2; ctx.fillText(lab, x, mid);
      ctx.textBaseline = "alphabetic";
    } });
    const card = { h: L.statH + L.head * 2.6, draw: (y) => {
      const cardH = card.h;
      const bx0 = x1 + 6 * u, bw0 = cw - 12 * u;
      ctx.fillStyle = C.paper2; ctx.fillRect(bx0, y, bw0, cardH);
      labelBorder(ctx, bx0, y, bw0, cardH, u);
      const ip = L.head * 0.75, hy = y + ip + L.head * 0.7;
      ruledHead(ctx, d.head, cx, hy, bx0 + ip + 4 * u, bx0 + bw0 - ip - 4 * u, L.head, L.head * 0.3, C.vermilion, 1.1 * u);
      const g = L.head * 0.36, sy = y + ip + L.head * 1.6, sw = (bw0 - 2 * ip - 8 * u - 2 * g) / 3;
      const sh = cardH - (sy - y) - ip;
      [d.q, d.t, d.s].forEach((st, i) => stat(ctx, bx0 + ip + 4 * u + i * (sw + g), sy, sw, sh, i === 1 ? C.vermilion : C.indigo, st, L));
    } };
    items.push(card);
    if (d.region) items.push({ opt: 2, h: L.region * 1.3, draw: (y) => {
      font(ctx, L.region, F.text, "italic");
      const t = fit(ctx, d.region, F.text, cw - L.region * 1.4, 1, L.region, L.region * 0.75, "italic").lines[0];
      const w = ctx.measureText(t).width, ps = L.region * 1.05, x = cx - (w + ps * 1.1) / 2, yb = y + L.region;
      pin(ctx, x, yb - ps * 0.85, ps, C.oxblood);
      ctx.fillStyle = C.ink2; ctx.fillText(t, x + ps * 1.1, yb);
    } });

    const avail = bottom - top - L.gap;
    const total = () => items.reduce((s, it, i) => s + it.h + (i ? (it.tight ? L.gap * 0.35 : L.gap) : 0), 0);
    // Too tall (long names): the brewing card gives up some height, then the other names go, then the region
    const shrink = () => { card.h = Math.max(L.statH * 0.72 + L.head * 2.6, card.h - Math.max(0, total() - avail)); };
    shrink();
    for (const lvl of [1, 2]) {
      if (total() <= avail) break;
      const k = items.findIndex((it) => it.opt === lvl);
      if (k >= 0) { items.splice(k, 1); card.h = L.statH + L.head * 2.6; shrink(); }
    }
    let y = top + L.gap * 0.5 + Math.max(0, (avail - total()) / 2);
    items.forEach((it, i) => { if (i) y += it.tight ? L.gap * 0.35 : L.gap; it.draw(y); y += it.h; });
  }

  async function render(d, kind = "card") {
    await loadFonts();
    const [W, H] = SIZES[kind];
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    draw(cv.getContext("2d"), d, kind);
    return cv;
  }
  const toBlob = (cv, type = "image/png", q) => new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), type, q));

  window.TeaShare = { render, toBlob, SIZES };
})();
